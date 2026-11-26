#!/usr/bin/env python3
"""english.py —— 下载文件和网页导出统一用英文（2026-11-26 用户：下载的表里中英混杂，全部改成英文）。

数据库里有几类中文：建库时规定的中文类别（蛋白类别、体系、处理类别、复配物类别、数值出处、方法状态）、
模型写成中文的个别原文字段（蛋白形态、蛋白来源、方法参数里的短语）、读图备注（「未编号」「第 N 张」）、
以及少数乱码字（上标 + 被识别成「接着」「迫」等）。这里按清点出来的全部写法逐条对照翻译：

  translate(text)  先整格对照（EXACT），再套固定句式（PATTERNS），再按词组替换（COMPOUNDS，长的先），
                   再把剩下的每段连续汉字按 RUNS 对照，最后把全角标点换成半角。
  leftover(text)   翻译后还剩的汉字（用来检查有没有漏网的）。

网站界面的中文类别不动（筛选和统计按中文键做）；网页导出在浏览器里用同一份对照（assets/terms_en.json，
由 write_terms() 生成），算法和这里一样。改对照表后重跑 build_site_data.py（或 --downloads-only）。
"""
import io
import json
import os
import re

HAN = re.compile(r'[㐀-䶿一-鿿]+')
WIDE = re.compile(r'[　-〿＀-￯]')
NEEDS = re.compile(r'[　-〿㐀-䶿一-鿿＀-￯]')

# ---- 整格对照：类别（和网站英文界面 assets/i18n.js 的 EN 一致）、数值出处、蛋白形态、蛋白来源等
CATEGORIES = {
    '植物蛋白': 'Plant protein', '乳蛋白': 'Dairy protein', '蛋类蛋白': 'Egg protein', '肉类或水产蛋白': 'Meat / aquatic protein',
    '其他动物蛋白': 'Other animal protein', '微生物蛋白': 'Microbial protein', '藻类蛋白': 'Algal protein', '昆虫蛋白': 'Insect protein',
    '多种来源': 'Mixed sources', '不明': 'Unknown', '溶液或分散液': 'Solution / dispersion', '乳液': 'Emulsion', '泡沫': 'Foam',
    '凝胶': 'Gel', '颗粒或纳米颗粒': 'Particles / nanoparticles', '复合物': 'Complex', '膜': 'Film', '粉末或固体': 'Powder / solid',
    '其他': 'Other', '物理法': 'Physical', '化学法': 'Chemical', '生物法': 'Biological', '复合法': 'Combined', '未处理': 'Untreated',
    '多糖': 'Polysaccharide', '多酚': 'Polyphenol', '油脂': 'Oil / lipid', '其他蛋白': 'Other protein', '肽': 'Peptide', '糖': 'Sugar',
    '盐或离子': 'Salt / ion', '表面活性剂或乳化剂': 'Surfactant / emulsifier', '交联剂': 'Cross-linker', '活性物质': 'Bioactive compound',
    '作者表格': 'Author table', '正文': 'Main text', '图反读': 'Figure', '图片表格反读': 'Table image',
    '已对应': 'matched', '原文未写明方法': 'not stated in the article',
    '来源于模型 (model-derived)': 'model-derived', '作者原值 (author-reported)': 'author-reported',
    '样品': 'Sample', '对照': 'control', '室温': 'room temperature',
}
PROTEIN_FORM = {
    '水解物': 'hydrolysate', '分离蛋白': 'protein isolate', '分离物': 'isolate', '醇溶蛋白': 'prolamin',
    '重组蛋白': 'recombinant protein', '浓缩蛋白': 'protein concentrate', '肌原纤维蛋白': 'myofibrillar protein',
    '单体蛋白': 'monomeric protein', '组分': 'fraction', '分离物或提取物': 'isolate or extract', '浓缩物': 'concentrate',
    '提取物': 'extract', '纯化蛋白': 'purified protein', '全粉': 'whole flour', '修饰蛋白': 'modified protein',
    '多肽': 'polypeptide', '蛋白水解物': 'protein hydrolysate', '粗提物': 'crude extract', '纳米颗粒': 'nanoparticles',
    '微凝胶': 'microgel', '酶': 'enzyme', '面筋蛋白（wheat gluten）': 'gluten protein (wheat gluten)', '天然态': 'native',
    '脱脂乳': 'skim milk', '合成肽': 'synthetic peptide', '酪蛋白': 'casein', '沉淀': 'precipitate',
    '蛋白分离物': 'protein isolate', '复合': 'complex', '溶菌酶': 'lysozyme', '酪蛋白酸钠': 'sodium caseinate',
    '种子粉末提取物': 'seed powder extract', '蛋白单体或分离组分': 'protein monomer or isolated fraction',
    '肌肉组织': 'muscle tissue', '明胶': 'gelatin', '胶体颗粒': 'colloidal particles', '全蛋白提取物': 'whole protein extract',
    '清蛋白': 'albumin', '多种形态混合': 'mixture of forms', '全谷物粉': 'whole-grain flour', '全豆粉': 'whole bean flour',
    '水解物或多肽': 'hydrolysate or polypeptide', '粉末': 'powder', '全粉/粉末': 'whole flour / powder',
    '蛋白质分离物': 'protein isolate', '组分分离产物': 'fractionation product', 'β-乳球蛋白': 'β-lactoglobulin',
    '单体或组分蛋白': 'monomeric or fractionated protein', '全大豆': 'whole soybean',
    '单体或天然蛋白': 'monomeric or native protein', '球蛋白': 'globulin', '粕': 'meal', '明胶水解物': 'gelatin hydrolysate',
    '组织': 'tissue', '单体': 'monomer', '酪蛋白酸盐': 'caseinate', '全豆粉末': 'whole bean powder',
    '脱脂乳粉': 'skim milk powder', '胶原蛋白': 'collagen', '水解物或肽': 'hydrolysate or peptide', '油体': 'oil bodies',
    '组分或馏分': 'fraction', '变性态': 'denatured', '全蛋白': 'whole protein', '酶制剂': 'enzyme preparation',
    '原蛋白或初提物': 'native protein or crude extract', '全粉/面粉': 'whole flour / flour',
    '脱脂乳粉 / 全乳蛋白': 'skim milk powder / total milk protein', '乳铁蛋白': 'lactoferrin', '鱼糜': 'surimi',
    '大豆粉': 'soy flour', '乳清蛋白高分子量组分': 'high-molecular-weight whey protein fraction', '整蛋白': 'intact protein',
    '谷蛋白': 'glutelin', '全料': 'whole material', '胶束酪蛋白': 'micellar casein', '全组分蛋白': 'whole protein (all fractions)',
    '提取液/上清液': 'extract / supernatant', '组织匀浆': 'tissue homogenate', '面粉': 'flour', '蛋白粉': 'protein powder',
    '天然蛋白': 'native protein', '胶原': 'collagen', '天然结合糖蛋白': 'native glycoprotein', '鱼分离蛋白': 'fish protein isolate',
    '全乳/脱脂乳蛋白': 'whole milk / skim milk protein', '全豆/粉末': 'whole bean / powder', '全菌体破碎物': 'whole-cell lysate',
    '组分蛋白': 'protein fraction', '胶束': 'micelles', '水解产物': 'hydrolysis product', '粗酶提取物': 'crude enzyme extract',
    '组织或整肉': 'tissue or whole meat', '种子': 'seed', '全麦粉': 'whole wheat flour', '天然': 'native',
    '分离组分': 'isolated fraction', '单体/级分': 'monomer / fraction', '配方乳粉复原乳': 'reconstituted formula milk powder',
    '白蛋白': 'albumin', '糖基化修饰蛋白': 'glycated protein', '蛋白质浓缩物': 'protein concentrate', '分级组分': 'graded fraction',
    '组分分离蛋白': 'fractionated protein', '乳清': 'whey', '面制品/面团': 'flour product / dough', '肌原纤维': 'myofibrils',
    '组织或未分离蛋白': 'tissue or unfractionated protein', '豆粉': 'bean flour', '粗蛋白': 'crude protein',
    '超声-糖基化修饰蛋白': 'ultrasound-assisted glycated protein', '重组蛋白及胰岛素溶液': 'recombinant protein and insulin solution',
    '整粒豆粉': 'whole-seed bean flour', '溶液': 'solution', '面粉或全粉': 'flour or whole flour', '单体或组分': 'monomer or fraction',
    '全谷物': 'whole grain', '原态蛋白': 'native protein', '天然状态': 'native state', '部分纯化蛋白': 'partially purified protein',
    '糖蛋白': 'glycoprotein', '总球蛋白': 'total globulin', '牛血清白蛋白': 'bovine serum albumin', '原蛋白': 'native protein',
    '蛋白提取物': 'protein extract', '蛋清': 'egg white', '蛋白组分': 'protein fraction', '纳米颗粒/复合物': 'nanoparticles / complex',
    '低蛋白级分': 'low-protein fraction', '胶原蛋白肽': 'collagen peptide', '颗粒': 'particles', '改性蛋白': 'modified protein',
    '天然分离物': 'native isolate', '单体或亚基': 'monomer or subunit', '整细胞破碎物/细胞碎片': 'whole-cell lysate / cell debris',
    '复配体系': 'formulated system', '纯化单体蛋白': 'purified monomeric protein', '豆浆': 'soy milk',
    '重组突变蛋白': 'recombinant mutant protein', '说明': 'note', '全乳': 'whole milk', '单体或天然状态': 'monomer or native state',
    '单体/纯化蛋白': 'monomer / purified protein', '天然提取物': 'natural extract',
    '单克隆抗体与重组蛋白': 'monoclonal antibody and recombinant protein', '单克隆抗体与白蛋白': 'monoclonal antibody and albumin',
    '重组蛋白与白蛋白': 'recombinant protein and albumin', '单克隆抗体、重组蛋白与白蛋白': 'monoclonal antibody, recombinant protein and albumin',
    '全细胞/细菌悬浮液': 'whole cells / bacterial suspension', '蛋白原料': 'protein raw material',
    '单体或天然多聚体蛋白': 'monomeric or native oligomeric protein', '胶原蛋白水解物': 'collagen hydrolysate', '纤丝': 'fibrils',
    '胰岛素溶液': 'insulin solution', '单体或分离物': 'monomer or isolate', '蛋白质提取物': 'protein extract', '混合物': 'mixture',
    '胶束酪蛋白 (micellar casein concentrate)': 'micellar casein concentrate', '胶束酪蛋白 (micellar casein)': 'micellar casein',
    '副产物粉末': 'by-product powder',
    '单体/多聚体纯化蛋白 (β-Lactoglobulin A)': 'purified monomeric / oligomeric protein (β-Lactoglobulin A)',
    '修饰蛋白 (β-Lactoglobulin–PEG conjugate)': 'modified protein (β-Lactoglobulin–PEG conjugate)',
    '修饰蛋白 (sulfitolyzed β-Lactoglobulin)': 'modified protein (sulfitolyzed β-Lactoglobulin)',
    '修饰蛋白 (sulfitolyzed β-Lactoglobulin–PEG conjugate)': 'modified protein (sulfitolyzed β-Lactoglobulin–PEG conjugate)',
    '去磷酸化酪蛋白': 'dephosphorylated casein', '微粒体膜': 'microsomal membranes', '混合或粗提': 'mixed or crude extract',
    '全大豆粉或大豆颗粒': 'whole soy flour or soy particles', '大豆分离蛋白': 'soy protein isolate', '大豆粗粉': 'coarse soy meal',
    '大豆碎粒': 'soybean grits', '全脂大豆粉': 'full-fat soy flour', '低脂大豆粉': 'low-fat soy flour', '浓缩乳清': 'whey concentrate',
    '蛋白质粉': 'protein powder', '整虾组织/肌肉匀浆': 'whole shrimp tissue / muscle homogenate', '整细胞': 'whole cells',
    '肌肉蛋白提取液': 'muscle protein extract',
    '酪蛋白酸钠、奶酪、脱脂奶粉及小麦面筋蛋白': 'sodium caseinate, cheese, skim milk powder and wheat gluten',
    '交联酪蛋白酸钠、奶酪、脱脂奶粉、乳清粉及小麦面筋蛋白': 'cross-linked sodium caseinate, cheese, skim milk powder, whey powder and wheat gluten',
    '低聚体': 'oligomer', '二肽': 'dipeptide', '纤维状蛋白': 'fibrillar protein', '脱糖基化蛋白': 'deglycosylated protein',
    '磷蛋白': 'phosphoprotein', '肉糜': 'minced meat', '冻干粉': 'freeze-dried powder',
    '牛血清白蛋白与乳清蛋白高分子量组分': 'bovine serum albumin and high-molecular-weight whey protein fraction',
}
PROTEIN_SOURCE = {
    '牛乳': 'bovine milk', '小麦': 'wheat', '大豆': 'soybean', '鸡卵': 'hen egg', '大麦': 'barley', '鸡蛋': 'hen egg', '马': 'horse',
    '乳清蛋白': 'whey protein', '玉米': 'maize',
    '葡萄 (Vitis vinifera L.) 与 酵母 (Saccharomyces cerevisiae)': 'grape (Vitis vinifera L.) and yeast (Saccharomyces cerevisiae)',
    '葡萄': 'grape', '葡萄 (Vitis vinifera L.)': 'grape (Vitis vinifera L.)', '乳': 'milk', '斑豆': 'pinto bean', '山羊乳': 'goat milk',
    '豌豆': 'pea', '猪': 'pig', '黑麦': 'rye', '小黑麦': 'triticale', '小米': 'millet', '菰米': 'wild rice', '菜豆': 'common bean',
    '黑豆': 'black bean', '小扁豆': 'lentil', '母乳': 'human milk', '鸡蛋清': 'hen egg white',
    '酵母 (Saccharomyces cerevisiae)': 'yeast (Saccharomyces cerevisiae)', '化学合成或提纯二肽': 'synthetic or purified dipeptide',
    '化学合成或提纯三肽': 'synthetic or purified tripeptide', '蛋类': 'egg',
}
EXACT = {}
for d in (PROTEIN_FORM, PROTEIN_SOURCE, CATEGORIES):         # 后面的优先（「其他」「复合物」等按类别译）
    EXACT.update(d)

# ---- 固定句式（正则）
PATTERNS = [
    (r'方法不确定：这一项有 (\d+) 种方法，分不清这个数用的哪种',
     r'unclear: \1 methods reported for this property; cannot tell which one gave this value'),
    (r'[（(]\s*第\s*(\d+)\s*张\s*[）)]', r' (image \1)'),           # 一张图拆成几个图片文件时的第几张
    (r'(\d+) / (\d+) 条找到', r'\1 / \2 found'),
    (r'文献\s*(\d+)', r'ref. \1'),
    (r'未编号(\d*)', r'unlabelled panel \1'),
    (r'图上没有编号', 'no panel label in the figure'),
    (r'([XY]) ?轴', r'\1 axis'),
]
# ---- 词组（含标点，整段替换；长的先）
COMPOUNDS = {
    '未说明（按文献方法）': 'not stated (method of the cited reference)',
    '总巯基（含8 M尿素变性）': 'total SH (8 M urea, denaturing)',
    '总巯基（含 8 M 尿素与 2% SDS）': 'total SH (8 M urea and 2% SDS)',
    '总巯基（含 5.0% SDS 变性加热）': 'total SH (5.0% SDS, heat-denatured)',
    '总巯基（加 SDS 和尿素变性）': 'total SH (SDS and urea, denaturing)',
    '总巯基（含8 M尿素和1% SDS）': 'total SH (8 M urea and 1% SDS)',
    '总巯基（含有 8 M urea）': 'total SH (with 8 M urea)',
    '总巯基（加尿素、SDS）': 'total SH (with urea and SDS)',
    '总巯基（加尿素变性）': 'total SH (urea-denatured)',
    '总巯基（含尿素变性）': 'total SH (urea-denatured)',
    '游离巯基（反应性巯基）': 'free SH (reactive SH)',
    '紫外吸收法测定上清液游离 EGCG': 'UV absorption of free EGCG in the supernatant',
    '活菌计数法（好氧培养 48 h 计数活菌数）': 'viable count (aerobic culture, viable cells counted after 48 h)',
    'S悬浮液/处理': 'S suspension/treatment',
    '鸡蛋布丁': 'egg pudding',
}
# ---- 剩下的连续汉字逐段对照（值为空串或符号的是乱码字：上标 + 被识别成汉字等）
RUNS = {
    '测定手段': 'measurement method', '紫外分光光度法': 'UV spectrophotometry', '紫外吸收法': 'UV absorption method',
    '重量法': 'gravimetric method', '总巯基': 'total SH', '分母': 'denominator', '测定类型': 'measurement type',
    '游离巯基': 'free SH', '稀释液': 'diluent', '含': 'with', '报告的径': 'reported diameter',
    '紫外吸光度法': 'UV absorbance method', '紫外': 'UV', '吸光度法': 'absorbance method',
    '可见分光光度法': 'visible spectrophotometry', '尿素': 'urea', '变性': 'denaturing', '比色法': 'colorimetric method',
    '微量分光光度法': 'micro-spectrophotometry', '烘干至恒重': 'oven-dried to constant weight', '折射率': 'refractive index',
    '和': 'and', '尿素变性': 'urea denaturation', '加': 'with', '正文': 'Main text', '杣文': 'Main text',
    '稀释倍数': 'dilution factor', '计算方式': 'calculation', '测定种类': 'measurement type', '分光光度法': 'spectrophotometry',
    '试剂': 'reagent', '方式': 'method', '活性巯基': 'reactive SH', '加尿素变性': 'urea-denatured',
    '恒重称量': 'weighed to constant weight', '尿素与': 'urea and', '蒸发': 'evaporation', '真空浓缩': 'vacuum concentration',
    '油相': 'oil phase', '水相': 'aqueous phase', '反应性巯基': 'reactive SH', '含有': 'containing',
    '平板活菌计数法': 'plate viable count', '平板计数法': 'plate count',
    '溶剂洗涤与索氏抽提重量法': 'solvent washing and Soxhlet extraction gravimetric method', '测定': 'determination',
    '烘干恒重法': 'oven drying to constant weight', '平板菌落计数法': 'plate colony count', '苯酚': 'phenol',
    '硫酸法': 'sulfuric acid method', '和尿素变性': 'and urea denaturation', '干燥至恒重': 'dried to constant weight',
    '变性加热': 'heat denaturation', '酚': 'phenol', '甲醛法': 'formaldehyde method', '亚硝酸钠': 'sodium nitrite',
    '硝酸铝法': 'aluminium nitrate method', '总油提取溶剂': 'total oil extraction solvent',
    '游离油提取溶剂': 'free oil extraction solvent', '离心力': 'centrifugal force', '离心温度': 'centrifugation temperature',
    '溶剂提取与旋转蒸发干燥称重': 'solvent extraction, rotary evaporation and weighing', '活菌计数法': 'viable count',
    '好氧培养': 'aerobic culture', '计数活菌数': 'viable cells counted', '微胶囊溶液体积': 'microcapsule solution volume',
    '破囊振荡转速': 'capsule-rupture shaking speed', '破囊振荡温度': 'capsule-rupture shaking temperature',
    '破囊振荡时间': 'capsule-rupture shaking time', '游离活菌分离方式': 'separation of free viable cells',
    '含尿素变性': 'urea-denatured', '尿素和': 'urea and', '吸光度': 'absorbance', '计算': 'calculation',
    '紫外可见分光光度法': 'UV-visible spectrophotometry', '荧光光谱法': 'fluorescence spectroscopy',
    '吸光度测定': 'absorbance measurement', '测定游离精油': 'free essential oil determination',
    '溶剂提取重量法': 'solvent-extraction gravimetric method', '未说明': 'not stated', '按文献方法': 'method of the cited reference',
    '加尿素': 'with urea', '未处理': 'untreated', '样品': 'sample', '对照': 'control', '室温': 'room temperature',
    '悬浮液': 'suspension', '处理': 'treatment',
    # 乱码字（读图/抽取时上标 + 等被识别成的汉字）
    '接着': '+', '迫': '+', '稍后': '+', '十': '+', '极': '+', '蚕': '', '融': '',
}
for d in (CATEGORIES,):                                      # 类别名出现在一格里的一部分时（如复配物括号里、「物理法、化学法」）
    for k, v in d.items():
        if HAN.fullmatch(k):
            RUNS.setdefault(k, v)
PUNCT = {'（': '(', '）': ')', '，': ', ', '：': ': ', '；': '; ', '、': ', ', '「': ' "', '」': '"', '〈': '<', '〉': '>',
         '～': '~', '＋': '+', '＜': '<', '＞': '>', '％': '%', '＆': '&', '･': '·', '。': '. ', '〇': '○', '　': ' '}
KEEP_COLS = {'title'}          # 论文原题里本来就有的汉字（如 Yangyu jiaotuan (洋芋搅团)）照原文
DROP_COLS = {'property_cn'}    # 只有中文的列不进下载文件

_PAT = [(re.compile(p), r) for p, r in PATTERNS]
_COMP = sorted(COMPOUNDS.items(), key=lambda kv: -len(kv[0]))


def _run(m):
    s, a, b = m.string, m.start(), m.end()
    en = RUNS.get(m.group(0))
    if en is None:
        return m.group(0)
    if any(ch.isalpha() for ch in en):                       # 英文词夹在字母数字中间时补空格
        if a > 0 and (s[a - 1].isalnum() or s[a - 1] in ')]'):
            en = ' ' + en
        if b < len(s) and (s[b].isalnum() or s[b] in '(['):
            en = en + ' '
    return en


def translate(text):
    if not text or not NEEDS.search(text):
        return text
    if text in EXACT:
        return EXACT[text]
    s = text
    for p, r in _PAT:
        s = p.sub(r, s)
    for zh, en in _COMP:
        if zh in s:
            s = s.replace(zh, en)
    s = HAN.sub(_run, s)
    if WIDE.search(s):
        s = re.sub(r'(?<=[\w\)\]])（', ' (', s)              # 括号前是字母数字时空一格
        s = re.sub(r'(?<=\d)：(?=\d)', ':', s)                # 比例 1：0.02：3
        s = ''.join(PUNCT.get(ch, ch) for ch in s)
    s = re.sub(r' {2,}', ' ', s).replace('( ', '(').replace(' )', ')').replace(' ,', ',').replace(' :', ':').strip()
    if ' / ' in s and HAN.search(text):                      # 样品别名列表：中文那个译完常和英文那个重复
        seen, parts = set(), []
        for part in s.split(' / '):
            if part.lower() not in seen:
                seen.add(part.lower())
                parts.append(part)
        s = ' / '.join(parts)
    return s


def translate_cell(col, text):
    """下载文件里按列翻译：处理类别是一组类别，和 treatment_types 一样用 | 隔开。"""
    if col == 'treatment_categories' and text:
        return ' | '.join(translate(x) for x in text.split('、') if x)
    if col in KEEP_COLS:
        return text
    return translate(text)


def leftover(text):
    return HAN.findall(text or '')


def write_terms(path):
    """给网页导出用的同一份对照（浏览器里的 translate 和上面一致）。"""
    data = {'exact': EXACT, 'patterns': PATTERNS, 'compounds': [list(kv) for kv in _COMP], 'runs': RUNS, 'punct': PUNCT}
    text = json.dumps(data, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    with io.open(path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(text)


if __name__ == '__main__':
    write_terms(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'terms_en.json'))
