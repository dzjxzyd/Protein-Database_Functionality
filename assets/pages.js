'use strict';
/* PDF —— 检索页以外的页面：首页（风格 A 深色横幅 + 统计仪表盘）、浏览、统计、性质分布页、下载、帮助、更新日志、数据篮、对比、论文页、样品页。 */
(() => {
  const A = window.PDF;
  const { $, esc, t, cat, zh, fmt, pct, clip, num, toast, ic, D, VX, SX, PX } = A;
  const SV = () => A.searchView;
  const hrefSearch = (obj) => { const h = new URLSearchParams(); for (const [k, v] of Object.entries(obj)) if (v !== '' && v !== undefined && v !== null) h.set(k, v); return A.searchHref(h); };
  let redraw = null;
  A.redrawPage = () => { if (redraw) redraw(); };
  const setRedraw = (fn) => { redraw = fn; fn(); };

  // 首页横幅右侧的凝胶网络纹理（logo 的六边形网络 + 天蓝蛋白链，低透明度）
  function heroArt() {
    let lines = '', nodes = '';
    const R = 34, w = Math.sqrt(3) * R;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) {
      const cx = c * w + (r % 2) * w / 2, cy = r * R * 1.5;
      const V = [...Array(6)].map((_, k) => { const a = (-90 + 60 * k) * Math.PI / 180; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
      lines += `<path d="M${V.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z"/>`;
      if ((r * 7 + c * 3) % 4 === 0) nodes += V.slice(0, 3).map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4"/>`).join('');
    }
    let coil = 'M';
    for (let i = 0; i <= 260; i++) { const tt = i / 260 * 5 * 2 * Math.PI, x = 4.2 * tt - 13 * Math.sin(tt), y = -13 * Math.cos(tt), a = -32 * Math.PI / 180;
      coil += `${(300 + x * Math.cos(a) - y * Math.sin(a)).toFixed(1)} ${(470 + x * Math.sin(a) + y * Math.cos(a)).toFixed(1)}${i < 260 ? 'L' : ''}`; }
    return `<svg class="hero-art" viewBox="0 0 560 520" aria-hidden="true"><g fill="none" stroke="#ffffff" stroke-width="1.6">${lines}</g><g fill="#ffffff">${nodes}</g><path d="${coil}" fill="none" stroke="#7cc8f2" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  const top = (arr, n, keep = () => true) => [...arr.keys()].filter((c) => arr[c] && keep(c)).sort((a, b) => arr[b] - arr[a]).slice(0, n);
  const EXAMPLES = [
    { zh: '大豆 · 超声 · 溶解度', en: 'Soybean · Ultrasound · Solubility', p: { prop: 'solubility', src: 'Soybean', tt: 'Ultrasound' } },
    { zh: '牛乳 · 加热 · 凝胶性', en: 'Bovine milk · Heating · Gelling', p: { prop: 'gelling', src: 'Milk (bovine)', tt: 'Heating' } },
    { zh: '粒径 · 动态光散射', en: 'Particle size · DLS', p: { prop: 'particle_size', method: 'Dynamic light scattering (DLS)' } },
    { zh: '10.1021/jf103771x', en: '10.1021/jf103771x', p: { paper: '10.1021/jf103771x' } },
  ];
  // 卡片标题；图表的下载按钮（PNG / SVG / 数据 CSV）放在卡片底部右侧
  const cardHead = (title, sub) => `<div class="card-head"><h3>${esc(title)}${sub ? ` <span class="sub">${esc(sub)}</span>` : ''}</h3></div>`;
  const cardFoot = (link, dl) => `<div class="card-foot">${link || ''}${dl ? A.chartDl(dl) : ''}</div>`;

  // 首页性质色环（11-15，借 ADMETlab 3.0 首页环形图的形式）：内圈 4 类、外圈 17 项等分，点一项进它的性质页
  function propWheel() {
    const X = A.X, L = A.lang() === 'zh' ? 0 : 1, C = 260, step = 360 / 17, gap = 1;
    const pt = (r, a) => { const q = (a - 90) * Math.PI / 180; return [C + r * Math.cos(q), C + r * Math.sin(q)]; };
    const f1 = (v) => v.toFixed(1);
    const arc = (r0, r1, a0, a1) => { const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
      return `M${f1(x0)},${f1(y0)}A${r1},${r1} 0 0 1 ${f1(x1)},${f1(y1)}L${f1(x2)},${f1(y2)}A${r0},${r0} 0 0 0 ${f1(x3)},${f1(y3)}Z`; };
    let outer = '', inner = '', k = 0;
    for (const [gk, gzh, gen, gshort, c1, c2, props] of X.PROP_GROUPS) {
      const g0 = k;
      for (const p of props) {
        const c = D.meta.props.indexOf(p), a0 = k * step + gap / 2, a1 = (k + 1) * step - gap / 2, [x, y] = pt(196, (a0 + a1) / 2), lbl = X.PROP_SHORT[p][L];
        const name = c >= 0 ? A.propName(c) : p, n = c >= 0 ? D.stats.propV[c] : 0;
        outer += `<a href="${A.propHref(p)}" aria-label="${esc(name)}"><title>${esc(name)} · ${esc(t('h_nvals', { n: fmt(n) }))}</title><path d="${arc(138, 252, a0, a1)}" fill="${c2}"/><text x="${f1(x)}" y="${f1(y + 4.5)}" font-size="${lbl.length >= (L ? 9 : 4) ? 12 : 13}">${esc(lbl)}</text></a>`;
        k++;
      }
      const a0 = g0 * step + gap / 2, a1 = k * step - gap / 2, [x, y] = pt(103, (a0 + a1) / 2);
      inner += `<a href="#/properties?g=${gk}" aria-label="${esc(L ? gen : gzh)}"><path d="${arc(72, 132, a0, a1)}" fill="${c1}"/><text class="cat" x="${f1(x)}" y="${f1(y + 4)}">${esc(L ? gshort : gzh)}</text></a>`;
    }
    const mark = $('logo-mark') ? `<g transform="translate(232 204) scale(.875)">${$('logo-mark').innerHTML}</g>` : '';
    return `<svg class="wheel" viewBox="0 0 520 520" aria-label="${esc(t('h_wheel'))}">${outer}${inner}<circle class="hub" cx="260" cy="260" r="64"/>${mark}<text class="hub-t" x="260" y="290">${esc(t('h_hub', { n: D.meta.props.length }))}</text></svg>`;
  }
  function wheelLegend() {
    const X = A.X, L = A.lang() === 'zh' ? 0 : 1;
    return X.PROP_GROUPS.map(([gk, gzh, gen, , c1, , props]) => {
      const codes = props.map((p) => D.meta.props.indexOf(p)).filter((c) => c >= 0), n = codes.reduce((a, c) => a + D.stats.propV[c], 0);
      return `<div class="wl-row"><i style="background:${c1}"></i><div><a class="wl-name" href="#/properties?g=${gk}">${esc(L ? gen : gzh)}</a> <span class="dim">${esc(t('h_nvals', { n: fmt(n) }))}</span>
        <div class="wl-chips">${codes.map((c) => `<a class="chip" href="${A.propHref(D.meta.props[c])}">${esc(A.propName(c))}</a>`).join('')}</div></div></div>`;
    }).join('');
  }
  const ENTRIES = [['search', '#/search', 'e_search', 'sky'], ['book', '#/properties', 'e_props', 'amber'], ['download', '#/download', 'e_dl', 'green'], ['robot', '#/help?s=ai', 'e_ai', 'violet']];

  // ================================================================ 首页 ==
  function renderHome() {
    const el = $('view-home'), st = D.stats, d = D.dict, rel = D.meta.release || {}, L = A.lang();
    const nSrc = st.srcS.filter((x) => x).length, nTT = st.ttS.filter((x) => x).length;
    const fields = ['all', 'prop', 'src', 'tt', 'method', 'journal', 'doi'];
    el.innerHTML = `<section class="hero">${heroArt()}<div class="hero-in">
        <h1>${t('h_title')}</h1>
        <div class="hero-badges"><span>${esc(t('h_ver', { v: rel.version || '' }))}</span><span>${esc(t('h_built', { d: D.meta.built }))}</span><span>${esc(t('h_nprops', { n: D.meta.props.length }))}</span></div>
        <p class="hero-lead">${esc(t('h_lead'))}</p>
        <form class="hero-search" id="hero-form" role="search"><select id="hero-fld" aria-label="${esc(t('fld_all'))}">${fields.map((f) => `<option value="${f}">${esc(t('fld_' + f))}</option>`).join('')}</select>
          <div class="ac"><input id="hero-q" type="search" placeholder="${esc(t('h_ph'))}" aria-label="${esc(t('h_ph'))}"></div><button class="go" type="submit">${ic('search')}${esc(t('h_go'))}</button></form>
        <div class="hero-links"><span class="ex">${esc(t('h_try'))}${EXAMPLES.map((e) => `<a href="${hrefSearch(e.p)}">${esc(e[L])}</a>`).join('')}</span></div>
        <div class="hero-links"><a href="#/search?tab=adv">${esc(t('h_adv'))}</a><a href="#/browse">${esc(t('h_browse'))}</a><a href="#/help">${esc(t('h_help'))}</a><a href="#/help?s=cite">${esc(t('h_cite'))}</a></div>
        <div class="hero-stats">${[['doc', D.nP, 'h_papers', hrefSearch({ view: 'p' })], ['flask', D.nS, 'h_samples', hrefSearch({ view: 's' })], ['chart', D.nV, 'h_values', '#/search'],
          ['leaf', nSrc, 'h_sources', '#/browse?tab=src'], ['wave', nTT, 'h_ttypes', '#/browse?tab=tt']].map(([i, n, k, h]) => `<a href="${h}">${ic(i, '')}<b>${fmt(n)}</b><span>${esc(t(k))}</span></a>`).join('')}</div>
      </div></section>
      <div class="wrap page">
        <a class="contrib-banner" href="#/contribute"><span class="cb-ic">${ic('people')}</span><span class="cb-text"><b>${esc(t('cb_title'))}</b><span>${esc(t('cb_lead'))}</span></span>
          <span class="cb-steps">${['cb_s1', 'cb_s2', 'cb_s3'].map((k, i) => `<span><i>${i + 1}</i>${esc(t(k))}</span>`).join('')}</span><span class="btn cb-go">${esc(t('cb_btn'))} →</span></a>
        <div class="grid-3 home-charts">
          <section class="card">${cardHead(t('h_props'), t('h_props_sub'))}<div class="chart-box" id="d-props"></div>${cardFoot(`<a href="#/stats">${esc(t('h_props_more'))}</a>`, 'd-props')}</section>
          <section class="card">${cardHead(t('h_src'), t('h_src_sub'))}<div class="chart-box" id="d-src"></div>${cardFoot(`<a href="#/browse?tab=src">${esc(t('h_src_more', { n: fmt(nSrc) }))}</a>`, 'd-src')}</section>
          <section class="card">${cardHead(t('h_tt'), t('h_tt_sub'))}<div class="chart-box" id="d-tt"></div>${cardFoot(`<a href="#/browse?tab=tt">${esc(t('h_tt_more', { n: fmt(nTT) }))}</a>`, 'd-tt')}</section>
        </div>
        <div class="entry-grid mt">${ENTRIES.map(([i, h, k, tone]) => `<a class="entry card" href="${h}"><span class="entry-ic ${tone}">${ic(i)}</span><span><b>${esc(t(k))} →</b><span>${esc(t(k + '_d'))}</span></span></a>`).join('')}</div>
        <section class="card wheel-card mt"><div class="wheel-fig">${propWheel()}</div>
          <div class="wheel-side"><h2>${esc(t('h_wheel'))}</h2><p class="dim">${esc(t('h_wheel_sub'))}</p><div class="wl">${wheelLegend()}</div></div></section>
        <p class="home-line">${esc(t('h_ver', { v: rel.version || '' }))} · ${esc(t('h_built', { d: D.meta.built }))} · <a href="#/changelog">${esc(t('nav_changelog'))}</a> · <span class="badge model">${esc(t('badge_model'))}</span> ${esc(t('h_line_model'))} · <a href="#/help?s=cite">${esc(t('h_line_cite'))}</a></p>
      </div>`;
    const go = (key, tok) => { location.hash = hrefSearch({ [key]: tok }); };
    setRedraw(() => {
      PFDCharts.hbar($('d-props'), top(st.propV, 10).map((c) => ({ key: D.meta.props[c], label: A.propName(c), value: st.propV[c] })), { labelWidth: 120, onClick: (k) => go('prop', k), valueFmt: fmt });
      PFDCharts.hbar($('d-src'), top(st.srcS, 10).map((c) => ({ key: d.src[c], label: A.srcLabel(c), value: st.srcS[c] })), { labelWidth: 110, onClick: (k) => go('src', k), valueFmt: fmt });
      PFDCharts.hbar($('d-tt'), top(st.ttS, 10, (c) => !A.isRoutine(c)).map((c) => ({ key: d.tt[c], label: A.ttLabel(c), value: st.ttS[c] })), { labelWidth: 130, onClick: (k) => go('tt', k), valueFmt: fmt });
    });
    const fld = $('hero-fld'), q = $('hero-q');
    const pick = (it) => { location.hash = it.type === 'doi' ? hrefSearch({ paper: it.tok }) : hrefSearch({ [it.key]: it.tok }); };
    const submit = (text) => {
      const f = fld.value;
      if (!text) { location.hash = '#/search'; return; }
      if (f === 'doi' || /^(https?:\/\/(dx\.)?doi\.org\/)?10\.\d{4,9}\//i.test(text)) { location.hash = hrefSearch({ paper: text.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '') }); return; }
      if (f !== 'all') { const it = A.acSearch(text, f)[0]; if (it) { pick(it); return; } }
      location.hash = hrefSearch({ q: text });
    };
    A.attachAC(q, { only: () => (fld.value === 'all' ? null : fld.value), onPick: pick, onEnter: submit });
    $('hero-form').onsubmit = (e) => { e.preventDefault(); submit(q.value.trim()); };
  }

  // ================================================================ 性质说明 ==
  // 11-15 新页（借 ADMETlab 3.0「Endpoints Explanation」的形式）：17 项按四类成表，测什么 / 常见单位 / 最常用测试方法 / 数值数；单位和方法从库里现算
  let PROP_METHODS = null;
  function propMethods() {
    if (PROP_METHODS) return PROP_METHODS;
    const C = D.c, other = D.dict.method.findIndex((m) => m && m[0] === 'Other method'), out = D.meta.props.map(() => new Map());
    const stdU = new Uint8Array(D.dict.unit.length), noU = D.dict.unit.indexOf('');      // 标准单位 = 有数值换算到它的单位；再加「无单位」
    if (noU >= 0) stdU[noU] = 1;
    for (let i = 0; i < D.nV; i++) { const m = C.vm[i]; if (C.vstd[i] === C.vstd[i]) stdU[C.vu[i]] = 1; if (m >= 3 && m !== other) { const mp = out[C.vp[i]]; mp.set(m, (mp.get(m) || 0) + 1); } }
    out.stdU = stdU;
    return (PROP_METHODS = out);
  }
  function renderProps(params) {
    const el = $('view-props'), st = D.stats, d = D.dict, X = A.X, L = A.lang() === 'zh' ? 0 : 1, PM = propMethods();
    const groups = X.PROP_GROUPS.map(([gk, gzh, gen, , c1, , props]) => {
      const codes = props.map((p) => D.meta.props.indexOf(p)).filter((c) => c >= 0), n = codes.reduce((a, c) => a + st.propV[c], 0);
      const rows = codes.map((c) => {
        const key = D.meta.props[c], tot = st.propV[c];
        const units = [...st.propUnit[c].entries()].filter(([u, k]) => PM.stdU[u] && k >= tot * 0.03).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([u]) => d.unit[u] || t('no_unit')).join(' · ');
        const methods = [...PM[c].entries()].filter(([, k]) => k >= tot * 0.01).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m, k]) => `${esc(A.methodName(m))} <span class="dim">${fmt(k)}</span>`).join('<br>');
        return `<tr><td><a class="strong" href="${hrefSearch({ prop: key })}">${esc(A.propName(c))}</a><div class="dim">${esc(X.PROP_NAMES[key][L ? 0 : 1])}</div></td>
          <td>${esc(X.PROP_DEF[key][L])}</td><td>${esc(units || '—')}</td><td>${methods || '—'}</td><td class="tnum">${fmt(tot)}</td><td class="nowrap"><a href="${A.propHref(key)}">${esc(t('pr_dist'))}</a></td></tr>`;
      }).join('');
      return `<section class="card mt pr-group" id="pg-${gk}"><div class="pr-head"><i style="background:${c1}"></i><h2>${esc(L ? gen : gzh)}</h2><span class="dim">${L ? '' : esc(gen) + ' · '}${esc(t('h_nvals', { n: fmt(n) }))}</span></div>
        <div class="mini-wrap"><table class="mini pr-table"><thead><tr><th>${esc(t('pr_th_prop'))}</th><th>${esc(t('pr_th_def'))}</th><th>${esc(t('pr_th_unit'))}</th><th>${esc(t('pr_th_methods'))}</th><th class="tnum">${esc(t('pr_th_n'))}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
    }).join('');
    el.innerHTML = `<div class="wrap page"><div class="page-title">${ic('book')}<h1>${esc(t('nav_props'))}</h1></div><p class="page-sub">${esc(t('pr_sub'))}</p>
      <div class="pr-jump">${X.PROP_GROUPS.map(([gk, gzh, gen, , c1]) => `<a class="chip" href="#/properties?g=${gk}"><i style="background:${c1}"></i>${esc(L ? gen : gzh)}</a>`).join('')}</div>
      ${groups}<p class="hint mt">${esc(t('pr_note'))}</p></div>`;
    const g = params.get('g');
    if (g && $('pg-' + g)) setTimeout(() => $('pg-' + g).scrollIntoView({ block: 'start' }), 0);
    redraw = null;
  }

  // ================================================================ 浏览 ==
  function renderBrowse(params) {
    const el = $('view-browse'), st = D.stats, d = D.dict, tab = ['prop', 'src', 'tt', 'method', 'journal'].includes(params.get('tab')) ? params.get('tab') : 'prop';
    const az = params.get('sort') === 'az';
    const item = (href, label, right, ratio, sub) => `<a class="bitem" href="${href}"><div class="t">${esc(label)}<span>${esc(right)}</span></div><div class="bar"><i style="width:${Math.max(2, ratio * 100).toFixed(1)}%"></i></div>${sub ? `<div class="s">${esc(sub)}</div>` : ''}</a>`;
    const sortCodes = (codes, n, label) => codes.sort(az ? (a, b) => label(a).localeCompare(label(b)) : (a, b) => n[b] - n[a]);
    let body = '';
    if (tab === 'prop') {
      const rows = top(st.propV, 99).map((c) => {
        const units = [...st.propUnit[c].entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([u]) => d.unit[u] || t('no_unit')).join(' · ');
        return `<tr><td><b>${esc(A.propName(c))}</b><div class="dim">${esc(A.lang() === 'zh' ? A.X.PROP_NAMES[D.meta.props[c]][1] : A.X.PROP_NAMES[D.meta.props[c]][0])}</div></td>
          <td class="tnum">${fmt(st.propV[c])}</td><td class="tnum">${fmt(st.propS[c])}</td><td class="tnum">${fmt(st.propP[c])}</td><td class="tnum">${pct(st.propModel[c], st.propV[c])}%</td>
          <td class="tnum">${pct(st.propSD[c], st.propV[c])}%</td><td>${esc(units)}</td>
          <td><div class="actions"><a class="btn small" href="${hrefSearch({ prop: D.meta.props[c] })}">${esc(t('br_search'))}</a><a class="btn ghost small" href="${A.propHref(D.meta.props[c])}">${esc(t('br_dist'))}</a></div></td></tr>`;
      }).join('');
      body = `<div class="mini-wrap"><table class="mini ptable"><thead><tr><th>${esc(t('f_prop'))}</th><th>${esc(t('h_values'))}</th><th>${esc(t('h_samples'))}</th><th>${esc(t('h_papers'))}</th><th>${esc(t('k_model'))}</th><th>${esc(t('k_sd'))}</th><th>${esc(t('br_units'))}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
    } else if (tab === 'src') {
      const byCat = new Map();
      d.src.forEach((v, c) => { if (!st.srcS[c]) return; const k = st.srcCat[c]; if (!byCat.has(k)) byCat.set(k, []); byCat.get(k).push(c); });
      const cats = [...byCat.keys()].sort((a, b) => st.pcatS[b] - st.pcatS[a]), max = Math.max(...st.srcS);
      body = cats.map((k) => `<div class="bgroup"><h3>${esc(cat(d.pcat[k]))} <span class="dim">${esc(t('n_samples', { n: fmt(st.pcatS[k]) }))}</span></h3><div class="bitems">${sortCodes(byCat.get(k), st.srcS, A.srcLabel).map((c) =>
        item(hrefSearch({ src: d.src[c] }), A.srcLabel(c), fmt(st.srcS[c]), st.srcS[c] / max, `${A.lang() === 'zh' ? d.src[c] + ' · ' : ''}${t('br_n', { v: fmt(st.srcV[c]), s: fmt(st.srcS[c]), p: fmt(st.srcP[c]) })}`)).join('')}</div></div>`).join('');
    } else if (tab === 'tt') {
      const mod = [], rout = [];
      d.tt.forEach((v, c) => { if (st.ttS[c]) (A.isRoutine(c) ? rout : mod).push(c); });
      const max = Math.max(...st.ttS);
      const grp = (title, codes) => `<div class="bgroup"><h3>${esc(title)} <span class="dim">${codes.length}</span></h3><div class="bitems">${sortCodes(codes, st.ttS, A.ttLabel).map((c) =>
        item(hrefSearch({ tt: d.tt[c] }), A.ttLabel(c), fmt(st.ttS[c]), st.ttS[c] / max, `${A.lang() === 'zh' ? d.tt[c] + ' · ' : ''}${t('br_n', { v: fmt(st.ttV[c]), s: fmt(st.ttS[c]), p: fmt(st.ttP[c]) })}`)).join('')}</div></div>`;
      body = grp(t('br_mod'), mod) + grp(t('br_routine'), rout);
    } else if (tab === 'method') {
      body = `<p class="hint" style="margin:0 0 12px">${esc(t('br_method_note'))}</p>` + top(st.propV, 99).map((c) => {
        const ms = [...st.propMethod[c].entries()].filter(([m]) => m >= 3).sort((a, b) => b[1] - a[1]);
        const max = ms.length ? ms[0][1] : 1;
        return `<div class="bgroup"><h3>${esc(A.propName(c))} <span class="dim">${esc(t('n_values', { n: fmt(st.propV[c]) }))}</span></h3><div class="bitems">${ms.slice(0, 12).map(([m, n]) =>
          item(hrefSearch({ prop: D.meta.props[c], method: d.method[m][0] }), A.methodName(m), fmt(n), n / max, A.lang() === 'zh' ? d.method[m][0] : '')).join('')}</div></div>`;
      }).join('');
    } else {
      const codes = sortCodes(d.journal.map((_, c) => c).filter((c) => st.journalP[c]), st.journalP, (c) => d.journal[c]), max = Math.max(...st.journalP);
      body = `<div class="bitems">${codes.map((c) => item(hrefSearch({ journal: d.journal[c] }), d.journal[c] || t('unknown'), t('n_papers', { n: fmt(st.journalP[c]) }), st.journalP[c] / max, t('n_values', { n: fmt(st.journalV[c]) }))).join('')}</div>`;
    }
    const tabs = [['prop', 'br_tab_prop'], ['src', 'br_tab_src'], ['tt', 'br_tab_tt'], ['method', 'br_tab_method'], ['journal', 'br_tab_journal']];
    const sortable = tab === 'src' || tab === 'tt' || tab === 'journal';
    el.innerHTML = `<div class="wrap page"><div class="panel"><div class="panel-head"><div class="page-title">${ic('grid')}<h1>${esc(t('br_title'))}</h1></div><p class="page-sub">${esc(t('br_sub'))}</p></div>
      <div class="tabbar" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${k === tab}" onclick="location.hash='#/browse?tab=${k}${az ? '&sort=az' : ''}'">${esc(t(l))}</button>`).join('')}</div>
      <div class="pane">${sortable ? `<div class="actions" style="margin-bottom:12px"><span class="seg"><button type="button" aria-pressed="${!az}" onclick="location.hash='#/browse?tab=${tab}'">${esc(t('br_sort_n'))}</button><button type="button" aria-pressed="${az}" onclick="location.hash='#/browse?tab=${tab}&sort=az'">${esc(t('br_sort_az'))}</button></span></div>` : ''}${body}</div></div></div>`;
    redraw = null;
  }

  // ================================================================ 统计 ==
  function renderStats() {
    const el = $('view-stats'), st = D.stats, d = D.dict;
    const nSrc = st.srcS.filter((x) => x).length, nTT = st.ttS.filter((x) => x).length, nM = st.methodV.filter((x, c) => x && c >= 3).length;
    const kpi = (lbl, v, note) => `<div class="kpi"><div class="lbl">${esc(lbl)}</div><div class="val">${v}</div>${note ? `<div class="note">${esc(note)}</div>` : ''}</div>`;
    const charts = [['st-props', 'st_props'], ['st-model', 'st_model'], ['st-src', 'st_src'], ['st-tt', 'st_tt'], ['st-mt', 'st_mt'], ['st-pcat', 'st_pcat'],
      ['st-form', 'st_form'], ['st-tcat', 'st_tcat'], ['st-sd', 'st_sd'], ['st-jr', 'st_jr'], ['st-sys', 'st_sys']];
    el.innerHTML = `<div class="wrap page"><div class="page-title">${ic('chart')}<h1>${esc(t('st_title'))}</h1></div><p class="page-sub">${esc(t('st_sub'))}</p>
      <div class="kpis mt">${kpi(t('h_papers'), fmt(D.nP))}${kpi(t('h_samples'), fmt(D.nS))}${kpi(t('h_values'), fmt(D.nV))}${kpi(t('k_methods'), fmt(D.meta.methods))}
        ${kpi(t('h_sources'), fmt(nSrc))}${kpi(t('h_ttypes'), fmt(nTT))}${kpi(t('k_mnames'), fmt(nM))}${kpi(t('k_journals'), fmt(st.journalP.filter((x) => x).length))}
        ${kpi(t('k_model'), pct(st.model, D.nV) + '%', fmt(st.model))}${kpi(t('k_sd'), pct(st.sd, D.nV) + '%', fmt(st.sd))}</div>
      <div class="grid-2 mt">${charts.map(([id, k]) => `<section class="card">${cardHead(t(k))}<div class="chart-box" id="${id}"></div>${cardFoot('', id)}</section>`).join('')}</div></div>`;
    const go = (key, tok) => { location.hash = hrefSearch({ [key]: tok }); };
    const P = D.meta.props, pcFmt = (v) => v.toFixed(1) + '%';
    setRedraw(() => {
      PFDCharts.hbar($('st-props'), top(st.propV, 99).map((c) => ({ key: P[c], label: A.propName(c), value: st.propV[c] })), { labelWidth: 150, onClick: (k) => go('prop', k), valueFmt: fmt, csvValue: 'values' });
      PFDCharts.hbar($('st-model'), top(st.propV, 99).map((c) => ({ key: P[c], label: A.propName(c), value: st.propModel[c] / st.propV[c] * 100 })).sort((a, b) => b.value - a.value), { labelWidth: 150, valueFmt: pcFmt, csvValue: 'percent' });
      PFDCharts.hbar($('st-sd'), top(st.propV, 99).map((c) => ({ key: P[c], label: A.propName(c), value: st.propSD[c] / st.propV[c] * 100 })).sort((a, b) => b.value - a.value), { labelWidth: 150, valueFmt: pcFmt, csvValue: 'percent' });
      PFDCharts.hbar($('st-src'), top(st.srcS, 20).map((c) => ({ key: d.src[c], label: A.srcLabel(c), value: st.srcS[c] })), { labelWidth: 150, onClick: (k) => go('src', k), valueFmt: fmt, csvValue: 'samples' });
      PFDCharts.hbar($('st-tt'), top(st.ttS, 20, (c) => !A.isRoutine(c)).map((c) => ({ key: d.tt[c], label: A.ttLabel(c), value: st.ttS[c] })), { labelWidth: 170, onClick: (k) => go('tt', k), valueFmt: fmt, csvValue: 'samples' });
      PFDCharts.hbar($('st-mt'), top(st.methodV, 20, (c) => c >= 3 && d.method[c][0] !== 'Other method').map((c) => ({ key: d.method[c][0], label: A.methodName(c), value: st.methodV[c] })), { labelWidth: 200, onClick: (k) => go('method', k), valueFmt: fmt, csvValue: 'values' });
      PFDCharts.hbar($('st-pcat'), top(st.pcatS, 99).map((c) => ({ key: d.pcat[c], label: cat(d.pcat[c]), value: st.pcatS[c] })), { labelWidth: 150, onClick: (k) => go('pcat', k), valueFmt: fmt, csvValue: 'samples' });
      PFDCharts.hbar($('st-form'), top(st.formS, 99).map((c) => ({ key: d.form[c] || '-', label: A.formLabel(c), value: st.formS[c] })), { labelWidth: 170, onClick: (k) => go('form', k), valueFmt: fmt, csvValue: 'samples' });
      PFDCharts.hbar($('st-tcat'), top(st.tcatS, 99).map((c) => ({ key: A.TCAT_NAMES[c], label: cat(A.TCAT_NAMES[c]), value: st.tcatS[c] })), { labelWidth: 120, onClick: (k) => go('tcat', k), valueFmt: fmt, csvValue: 'samples' });
      PFDCharts.hbar($('st-jr'), top(st.journalP, 99).map((c) => ({ key: d.journal[c], label: d.journal[c] || t('unknown'), value: st.journalP[c] })), { labelWidth: 240, onClick: (k) => go('journal', k), valueFmt: fmt, csvValue: 'papers' });
      PFDCharts.hbar($('st-sys'), top(st.sysS, 99).map((c) => ({ key: d.sys[c], label: cat(d.sys[c]), value: st.sysS[c] })), { labelWidth: 150, onClick: (k) => go('sys', k), valueFmt: fmt, csvValue: 'samples' });
    });
  }

  // ================================================================ 性质分布页 ==
  async function renderProperty(params) {
    const el = $('view-property'), C = D.c, d = D.dict, st = D.stats;
    let pc = D.meta.props.indexOf(params.get('prop') || 'solubility');
    if (pc < 0) pc = 0;
    const srcTok = params.get('src') || '', ttTok = params.get('tt') || '';
    const sc = srcTok ? d.src.indexOf(srcTok) : -1, tc = ttTok ? d.tt.indexOf(ttTok) : -1;
    const opt = { median: params.get('median') !== '0', sort: params.get('sort') === 'median', origin: params.get('origin') === '1' };
    const idx = [];
    for (let i = 0; i < D.nV; i++) {
      if (C.vp[i] !== pc) continue;
      const s = C.vs[i];
      if (sc >= 0 && !A.srcOf(s).includes(sc)) continue;
      if (tc >= 0 && !A.ttOf(s).includes(tc)) continue;
      idx.push(i);
    }
    const samples = A.resultSamples(idx), papers = A.resultPapers(idx);
    const uc = new Map(), mc = new Map();
    let nModel = 0;
    for (const i of idx) { if (D.veff[i] === D.veff[i]) uc.set(C.vu[i], (uc.get(C.vu[i]) || 0) + 1); mc.set(C.vm[i], (mc.get(C.vm[i]) || 0) + 1); nModel += C.vo[i] & 1; }
    const units = [...uc.entries()].sort((a, b) => b[1] - a[1]);
    let unit = units.length ? units[0][0] : -1;
    const up = params.get('unit');
    if (up !== null) { const u = d.unit.indexOf(up === '-' ? '' : up); if (uc.has(u)) unit = u; }
    const unitLbl = unit >= 0 ? (d.unit[unit] || t('no_unit')) : '';
    const plotted = idx.filter((i) => C.vu[i] === unit && D.veff[i] === D.veff[i]);
    const byP = new Map();
    for (const i of plotted) { const p = C.sp[C.vs[i]]; if (!byP.has(p)) byP.set(p, []); byP.get(p).push(i); }
    const q = PFDCharts.quantile, med = (arr) => q(arr.map((i) => D.veff[i]).sort((a, b) => a - b), 0.5);
    let groups = [...byP.entries()].sort((a, b) => b[1].length - a[1].length);
    const MAXG = 30, cut = groups.length > MAXG;
    groups = groups.slice(0, MAXG);
    if (opt.sort) groups.sort((a, b) => med(a[1]) - med(b[1]));
    const self = (o) => { const h = new URLSearchParams(); h.set('prop', D.meta.props[pc]); if (srcTok) h.set('src', srcTok); if (ttTok) h.set('tt', ttTok);
      const u = o.unit !== undefined ? o.unit : (unit >= 0 && units.length && unit !== units[0][0] ? (d.unit[unit] || '-') : null); if (u !== null && u !== undefined) h.set('unit', u);
      const m = o.median ?? opt.median, so = o.sort ?? opt.sort, or = o.origin ?? opt.origin; if (!m) h.set('median', '0'); if (so) h.set('sort', 'median'); if (or) h.set('origin', '1'); return '#/property?' + h; };
    const title = [A.propName(pc), sc >= 0 ? A.srcLabel(sc) : '', tc >= 0 ? A.ttLabel(tc) : ''].filter(Boolean).join(' · ');
    const srcOpts = top(st.srcS, 80), ttOpts = top(st.ttS, 99, (c) => !A.isRoutine(c));
    const sel = (id, items, cur, label) => `<label class="lbl-inline">${esc(label)} <select id="${id}">${items}</select></label>`;
    const sumRow = (arr) => { const v = arr.map((i) => D.veff[i]).sort((a, b) => a - b); return [v.length, v[0], q(v, 0.25), q(v, 0.5), q(v, 0.75), v[v.length - 1]]; };
    const methods = [...mc.entries()].sort((a, b) => b[1] - a[1]);
    el.innerHTML = `<div class="wrap page"><div class="crumbs"><a href="#/">${esc(t('nav_home'))}</a> / <a href="#/browse">${esc(t('nav_browse'))}</a> / ${esc(t('pp_prop'))}</div>
      <div class="page-head"><div><h1>${esc(t('pp_title', { x: title }))}</h1>
        <div class="stat-line" style="margin-top:8px"><span>${t('br_n', { v: `<b>${fmt(idx.length)}</b>`, s: `<b>${fmt(samples.length)}</b>`, p: `<b>${fmt(papers.length)}</b>`})}</span>
          <span>${esc(t('pp_origin'))}: ${esc(t('o_author'))} <b>${fmt(idx.length - nModel)}</b> · ${esc(t('badge_model'))} <b>${fmt(nModel)}</b></span></div></div>
        <div class="actions"><a class="btn small" href="${hrefSearch({ prop: D.meta.props[pc], src: srcTok, tt: ttTok })}">${ic('search')}${esc(t('pp_in_search'))}</a>
          <button class="btn ghost small" type="button" id="pp-basket">${ic('cart')}${esc(t('pp_basket'))}</button>
          <button class="btn ghost small" type="button" id="pp-csv">${ic('download')}CSV</button><button class="btn ghost small" type="button" id="pp-xlsx">Excel</button>
          <button class="btn ghost small" type="button" id="pp-copy">${ic('link')}${esc(t('pp_copy'))}</button></div></div>
      <div class="panel"><div class="pane"><div class="pselect">
        ${sel('pp-prop', D.meta.props.map((p, c) => `<option value="${p}" ${c === pc ? 'selected' : ''}>${esc(A.propName(c))}</option>`).join(''), pc, t('pp_prop'))}
        ${sel('pp-src', `<option value="">${esc(t('pp_any'))}</option>` + srcOpts.map((c) => `<option value="${esc(d.src[c])}" ${c === sc ? 'selected' : ''}>${esc(A.srcLabel(c))} (${fmt(st.srcS[c])})</option>`).join(''), sc, t('pp_src'))}
        ${sel('pp-tt', `<option value="">${esc(t('pp_any'))}</option>` + ttOpts.map((c) => `<option value="${esc(d.tt[c])}" ${c === tc ? 'selected' : ''}>${esc(A.ttLabel(c))} (${fmt(st.ttS[c])})</option>`).join(''), tc, t('pp_tt'))}
        ${units.length ? sel('pp-unit', units.map(([u, n]) => `<option value="${esc(d.unit[u] || '-')}" ${u === unit ? 'selected' : ''}>${esc(d.unit[u] || t('no_unit'))} (${fmt(n)})</option>`).join(''), unit, t('pp_unit')) : ''}
        <label class="lbl-inline"><input type="checkbox" id="pp-med" ${opt.median ? 'checked' : ''}> ${esc(t('pp_median'))}</label>
        <label class="lbl-inline"><input type="checkbox" id="pp-sort" ${opt.sort ? 'checked' : ''}> ${esc(t('pp_sort'))}</label>
        <label class="lbl-inline"><input type="checkbox" id="pp-orig" ${opt.origin ? 'checked' : ''}> ${esc(t('pp_byorigin'))}</label></div>
        <div class="stat-line" style="margin-top:12px"><span>${esc(t('pp_methods'))}:</span>${methods.slice(0, 10).map(([m, n]) => `<span class="chip">${esc(A.methodName(m))} <b>${fmt(n)}</b></span>`).join('')}</div></div></div>
      <section class="card mt">${cardHead(t('pp_chart'), unitLbl ? t('pp_unit_note', { u: unitLbl, n: fmt(plotted.length) }) : '')}
        ${opt.origin ? `<div class="legend" style="padding-top:8px"><span><i style="background:var(--series-1)"></i>${esc(t('o_author'))}</span><span><i class="ring"></i>${esc(t('o_model'))}</span></div>` : ''}
        <div class="chart-box" id="pp-chart"></div>${cut ? `<div class="chart-note">${esc(t('pp_more_groups', { n: MAXG }))}</div>` : ''}${cardFoot('', 'pp-chart')}</section>
      <div class="mt">
        <details class="fold" open><summary>${esc(t('pp_sum'))}</summary><div class="fold-body"><div class="mini-wrap"><table class="mini data-table"><thead><tr><th>${esc(t('pp_paper'))}</th><th>n</th><th>min</th><th>${esc(t('q1'))}</th><th>${esc(t('median'))}</th><th>${esc(t('q3'))}</th><th>max</th></tr></thead>
          <tbody>${plotted.length ? `<tr><td><b>${esc(t('all'))}</b> (${esc(unitLbl)})</td>${sumRow(plotted).map((x) => `<td class="n">${esc(PFDCharts.fmt(x))}</td>`).join('')}</tr>` : ''}${groups.map(([p, arr]) => `<tr><td><a href="${A.paperHref(p)}">${esc(D.doi[p])}</a></td>${sumRow(arr).map((x) => `<td class="n">${esc(PFDCharts.fmt(x))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div></details>
        <details class="fold" data-lazy="msum"><summary>${esc(t('pp_msum'))}</summary><div class="fold-body">${esc(t('loading'))}</div></details>
        <details class="fold" data-lazy="treat"><summary>${esc(t('pp_treat'))}</summary><div class="fold-body">${esc(t('loading'))}</div></details>
        <details class="fold" data-lazy="raw"><summary>${esc(t('pp_raw', { n: fmt(idx.length) }))}</summary><div class="fold-body">${esc(t('loading'))}</div></details>
      </div></div>`;
    const label = (p) => { let s = D.doi[p].split('/').slice(1).join('/'); if (s.startsWith('acs.')) s = s.slice(4); return s; };
    setRedraw(() => PFDCharts.strip($('pp-chart'), groups.map(([p, arr]) => ({ key: String(p), label: label(p), sub: 'n = ' + arr.length,
      values: arr.map((i) => ({ v: D.veff[i], m: C.vo[i] & 1, tip: `<b>${esc(PFDCharts.fmt(D.veff[i]))} ${esc(unitLbl)}</b>${C.vo[i] & 1 ? ' · ' + esc(t('badge_model')) : ''}<br>${esc(A.srcOf(C.vs[i]).map(A.srcLabel).join(' · '))}<br>${esc(D.doi[p])}` })) })),
      { yLabel: `${A.propName(pc)}${unit >= 0 && d.unit[unit] ? ' (' + unitLbl + ')' : ''}`, median: opt.median, byOrigin: opt.origin, empty: t('pp_none'), onClick: (k) => { location.hash = A.paperHref(+k); } }));
    const go = (o) => { location.hash = self(o); };
    $('pp-prop').onchange = (e) => { const h = new URLSearchParams(); h.set('prop', e.target.value); if (srcTok) h.set('src', srcTok); if (ttTok) h.set('tt', ttTok); location.hash = '#/property?' + h; };
    $('pp-src').onchange = (e) => { const h = new URLSearchParams(); h.set('prop', D.meta.props[pc]); if (e.target.value) h.set('src', e.target.value); if (ttTok) h.set('tt', ttTok); location.hash = '#/property?' + h; };
    $('pp-tt').onchange = (e) => { const h = new URLSearchParams(); h.set('prop', D.meta.props[pc]); if (srcTok) h.set('src', srcTok); if (e.target.value) h.set('tt', e.target.value); location.hash = '#/property?' + h; };
    if ($('pp-unit')) $('pp-unit').onchange = (e) => go({ unit: e.target.value });
    $('pp-med').onchange = (e) => go({ median: e.target.checked });
    $('pp-sort').onchange = (e) => go({ sort: e.target.checked });
    $('pp-orig').onchange = (e) => go({ origin: e.target.checked });
    $('pp-basket').onclick = () => { if (samples.length > 20 && !confirm(t('b_confirm_all', { n: fmt(samples.length) }))) return; A.basketAdd(samples); };
    const dl = async (kind) => { if (!(await A.prepareChunks([...idx.map((i) => A.chunkOf(4, i)), ...papers.map((p) => A.chunkOf(0, p))], idx.length))) return;
      await A.saveTable(A.valueTable(idx), 'pdfdb_' + D.meta.props[pc], kind, [{ name: 'methods', rows: A.methodSheet(papers) }]); };
    $('pp-csv').onclick = () => dl('csv').catch((e) => toast(t('load_fail', { e: e.message || e })));
    $('pp-xlsx').onclick = () => dl('xlsx').catch((e) => toast(t('load_fail', { e: e.message || e })));
    $('pp-copy').onclick = async () => { if (await A.copyText(location.href)) toast(t('copied')); };
    el.querySelectorAll('details[data-lazy]').forEach((det) => det.addEventListener('toggle', async () => {
      if (!det.open || det.dataset.done) return;
      det.dataset.done = '1';
      const body = det.querySelector('.fold-body'), kind = det.dataset.lazy;
      try {
        if (kind === 'msum') {
          await A.ensurePapers(papers);
          const out = [];
          for (const p of papers) for (const m of PX(p, 'methods') || []) if (m[1] === pc) out.push([p, m]);
          const show = (n) => out.slice(0, n).map(([p, m]) => `<div class="method-item" style="margin-bottom:8px"><div class="head"><b>${esc(A.methodName(m[2]))}</b><a class="dim" href="${A.paperHref(p)}">${esc(D.doi[p])} · ${esc(m[0])}</a></div>${SV().summaryHTML(m)}</div>`).join('');
          body.innerHTML = out.length ? show(40) + (out.length > 40 ? `<button class="link" type="button" id="msum-all">${esc(t('pp_show_more', { n: fmt(out.length) }))}</button>` : '') : `<div class="dim">${esc(t('pp_none'))}</div>`;
          if ($('msum-all')) $('msum-all').onclick = () => { body.innerHTML = show(out.length); };
        } else if (kind === 'treat') {
          const ss = samples.slice(0, 150);
          await A.ensureSamples(ss); await A.ensurePapers(ss.map((s) => C.sp[s]));
          body.innerHTML = `<div class="mini-wrap"><table class="mini"><thead><tr><th>${esc(t('col_sample'))}</th><th>${esc(t('col_treat'))}</th><th>${esc(t('col_paper'))}</th></tr></thead><tbody>${ss.map((s) => `<tr><td><a href="${A.sampleHref(s)}">${esc(A.sampleName(s))}</a></td><td><div>${esc(SV().treatText(s))}</div><div>${SV().typesHTML(s, 6)}</div></td><td class="dim">${esc(D.doi[C.sp[s]])}</td></tr>`).join('')}</tbody></table></div>${samples.length > 150 ? `<p class="hint">${esc(t('pp_shown', { n: 150 }))}</p>` : ''}`;
        } else {
          const vv = idx.slice(0, 300);
          await A.ensureValues(vv); await A.ensureSamples(vv.map((i) => C.vs[i]));
          body.innerHTML = `<div class="mini-wrap"><table class="mini"><thead><tr><th>${esc(t('col_sample'))}</th><th>${esc(t('col_measure'))}</th><th>${esc(t('col_value'))}</th><th>${esc(t('col_method'))}</th><th>${esc(t('col_source'))}</th></tr></thead><tbody>${vv.map((i) => `<tr><td><a href="${A.sampleHref(C.vs[i])}">${esc(A.sampleName(C.vs[i]))}</a></td><td>${esc(VX(i, 'name'))}</td><td class="val">${SV().valueHTML(i, true)}</td><td>${SV().methodHTML(i, false)}</td><td>${SV().sourceHTML(i, true)}</td></tr>`).join('')}</tbody></table></div>${idx.length > 300 ? `<p class="hint">${esc(t('pp_shown', { n: 300 }))} · <a href="${hrefSearch({ prop: D.meta.props[pc], src: srcTok, tt: ttTok })}">${esc(t('pp_in_search'))}</a></p>` : ''}`;
        }
      } catch (e) { body.textContent = t('load_fail', { e: e.message || e }); }
    }));
  }

  // ================================================================ 下载 ==
  const KEY_COLS = {
    papers: 'doi, title, journal', samples: 'sample_id, sample_name, protein_source(_std), protein_form(_std), protein_category, ingredients_summary, treatment_summary, treatment_types, system',
    ingredients: 'sample_id, name, category, amount', treatments: 'sample_id, step_no, treatment_method, category, treatment_type, temperature_c, time_min, ph, pressure_mpa, power_w, frequency_khz',
    treatment_params: 'sample_id, step_no, name, value, unit', measurements: 'measurement_id, sample_id, property, measure_name, value, sd, unit, value_std, unit_std, test_method, data_origin',
    measurement_conditions: 'measurement_id, name, value, unit', methods: 'doi, method_id, property, test_method, method_summary, reference, instrument, applies_to',
    flat_measurements: '…',
  };
  async function renderDownload() {
    const el = $('view-download'), rel = D.meta.release || {};
    el.innerHTML = `<div class="wrap page"><div class="page-title">${ic('download')}<h1>${esc(t('dl_title'))}</h1></div><p class="page-sub">${esc(t('dl_sub'))}</p><div id="dl-body" class="mt">${esc(t('loading'))}</div></div>`;
    let man;
    try {
      const ver = document.querySelector('meta[name="data-version"]')?.content || '';
      const res = await fetch('data/download/manifest.json?v=' + ver, { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      man = await res.json();
    } catch (e) { $('dl-body').innerHTML = `<div class="card empty-state">${esc(t('dl_manifest_fail', { e: e.message || e }))}</div>`; return; }
    const props = man.props || [], all = [...man.files, ...props];
    const pname = (p) => (A.X.PROP_NAMES[p] || [p, p])[A.lang() === 'zh' ? 0 : 1];
    const btn = (f) => `<a class="btn ghost small" href="${esc(f.path)}" download>${ic('download')}${esc(t('dl_btn'))}</a>`;
    // 11-11 起没有「全部数据」总包（七家合库后约 200 MB，超过 GitHub 单文件上限）：平铺表按性质分文件，关系表各一个文件
    $('dl-body').innerHTML = `<p class="dim">${esc(t('h_ver', { v: rel.version || '' }))} · ${esc(t('h_built', { d: man.built }))} · ${esc(t('dl_total', { n: fmt(all.length), s: A.bytes(all.reduce((a, f) => a + f.bytes, 0)) }))} · <a href="#/changelog">${esc(t('nav_changelog'))}</a></p>
      ${props.length ? `<section class="card mt"><div class="card-head"><h3>${esc(t('dl_flat'))}</h3></div><div class="card-body"><p class="hint" style="margin-top:0">${esc(t('dl_flat_sub'))}</p><div class="mini-wrap"><table class="mini"><thead><tr><th>${esc(t('dl_th_file'))}</th><th>${esc(t('dl_th_prop'))}</th><th>${esc(t('dl_th_rows'))}</th><th>${esc(t('dl_th_size'))}</th><th></th></tr></thead>
        <tbody>${props.map((f) => `<tr><td><b>flat_${esc(f.property)}.csv</b><div class="dim">${esc(t('ex_cols_all', { n: f.cols }))}</div></td><td>${esc(pname(f.property))}</td><td class="tnum">${fmt(f.rows)}</td><td class="tnum">${esc(A.bytes(f.bytes))}</td><td>${btn(f)}</td></tr>`).join('')}</tbody></table></div></div></section>` : ''}
      <section class="card mt"><div class="card-head"><h3>${esc(t('dl_tables'))}</h3></div><div class="card-body"><p class="hint" style="margin-top:0">${esc(t('dl_tables_sub'))}</p><div class="mini-wrap"><table class="mini"><thead><tr><th>${esc(t('dl_th_file'))}</th><th>${esc(t('dl_th_row'))}</th><th>${esc(t('dl_th_cols'))}</th><th>${esc(t('dl_th_rows'))}</th><th>${esc(t('dl_th_size'))}</th><th></th></tr></thead>
        <tbody>${man.files.map((f) => `<tr><td><b>${esc(f.table)}.csv</b><div class="dim">${esc(t('ex_cols_all', { n: f.cols }))}</div></td><td>${esc(t('tb_' + f.table))}</td><td class="dim">${esc(KEY_COLS[f.table] || '')}</td><td class="tnum">${fmt(f.rows)}</td><td class="tnum">${esc(A.bytes(f.bytes))}</td><td>${btn(f)}</td></tr>`).join('')}</tbody></table></div>
        <p class="hint">${esc(t('dl_fields'))} <a href="#/help?s=fields">${esc(t('dl_fields_link'))}</a></p></div></section>`;
  }

  // ================================================================ 帮助、更新日志 ==
  function renderHelp(params) {
    const el = $('view-help'), base = location.origin + location.pathname.replace(/[^/]*$/, '');
    const secs = (A.X.HELP[A.lang()] || A.X.HELP.zh).map(([id, title, html]) => [id, title, html.split('{BASE}').join(esc(base))]);
    el.innerHTML = `<div class="wrap page"><div class="page-title">${ic('help')}<h1>${esc(t('nav_help'))}</h1></div>
      <div class="help mt"><nav class="card toc" aria-label="${esc(t('nav_help'))}">${secs.map(([id, title]) => `<a href="#/help?s=${id}">${esc(title)}</a>`).join('')}<a href="#/changelog">${esc(t('nav_changelog'))}</a></nav>
        <div class="card help-body">${secs.map(([id, title, html]) => `<section id="help-${id}"><h2>${esc(title)}</h2>${html}</section>`).join('')}</div></div></div>`;
    const s = params.get('s');
    if (s && $('help-' + s)) setTimeout(() => $('help-' + s).scrollIntoView({ block: 'start' }), 0);
    el.querySelectorAll('pre[data-copy-pre]').forEach((pre) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost small pre-copy'; b.textContent = t('copy');
      b.onclick = async () => { if (await A.copyText(pre.textContent)) toast(t('copied')); };
      pre.before(b);
    });
    redraw = null;
  }
  function renderChangelog() {
    $('view-changelog').innerHTML = `<div class="wrap page"><div class="page-title">${ic('clock')}<h1>${esc(t('cl_title'))}</h1></div><p class="page-sub">${esc(t('cl_sub'))}</p>
      <div class="card mt"><div class="card-body" style="padding:22px 26px"><ul class="timeline">${(D.meta.releases || []).map((r) => `<li><span class="v">${esc(t('h_ver', { v: r.version }))}</span><span class="d">${esc(r.date)}</span><p>${esc(r[A.lang()] || r.zh)}</p></li>`).join('')}</ul></div></div></div>`;
    redraw = null;
  }

  // ================================================================ 数据篮、对比 ==
  const BK = { sel: new Set() };
  async function renderBasket() {
    const el = $('view-basket'), ss = A.basketSamples();
    redraw = null;
    const head = `<div class="page-title">${ic('cart')}<h1>${esc(t('bk_title'))}</h1></div><p class="page-sub">${esc(t('bk_sub'))}</p>`;
    if (!ss.length) { el.innerHTML = `<div class="wrap page">${head}<div class="card empty-state mt">${esc(t('bk_empty'))}</div></div>`; return; }
    el.innerHTML = `<div class="wrap page">${head}<div class="card empty-state mt">${esc(t('loading'))}</div></div>`;
    await A.ensureSamples(ss); await A.ensurePapers(ss.map((s) => D.c.sp[s]));
    const keys = new Set(ss);
    for (const s of [...BK.sel]) if (!keys.has(s)) BK.sel.delete(s);
    const nV = ss.reduce((a, s) => a + D.vFirst[s + 1] - D.vFirst[s], 0);
    const propsOf = (s) => { const m = new Map(); for (let i = D.vFirst[s]; i < D.vFirst[s + 1]; i++) m.set(D.c.vp[i], (m.get(D.c.vp[i]) || 0) + 1); return [...m.entries()].map(([c, n]) => `<span class="chip">${esc(A.propName(c))} <b>${n}</b></span>`).join(''); };
    el.innerHTML = `<div class="wrap page">${head}
      <div class="actions mt"><b>${esc(t('bk_count', { n: fmt(ss.length), v: fmt(nV) }))}</b><span style="flex:1"></span>
        <button class="btn small" type="button" id="bk-cmp">${esc(t('bk_compare'))}</button><button class="btn ghost small" type="button" id="bk-rm">${esc(t('bk_remove'))}</button>
        <button class="btn ghost small" type="button" id="bk-csv">${ic('download')}${esc(t('bk_csv'))}</button><button class="btn ghost small" type="button" id="bk-xlsx">${esc(t('bk_xlsx'))}</button>
        <button class="btn ghost small" type="button" id="bk-wide">${esc(t('bk_wide'))}</button><a class="btn ghost small" href="${hrefSearch({ batch: ss.map(A.sampleKey).join('|') })}">${esc(t('bk_search'))}</a>
        <button class="btn ghost small" type="button" id="bk-clear">${esc(t('bk_clear'))}</button></div>
      <div class="card mt"><div class="mini-wrap" style="border:0"><table class="mini"><thead><tr><th class="col-chk"><input type="checkbox" id="bk-all" aria-label="all"></th><th>${esc(t('col_sample'))}</th><th>${esc(t('col_protein'))}</th><th>${esc(t('col_treat'))}</th><th>${esc(t('col_props'))}</th><th>${esc(t('col_paper'))}</th></tr></thead>
        <tbody>${ss.map((s) => `<tr><td class="col-chk"><input type="checkbox" data-bks="${s}" ${BK.sel.has(s) ? 'checked' : ''}></td><td><a class="strong" href="${A.sampleHref(s)}">${esc(A.sampleName(s))}</a><div class="dim">${esc(t('sample_n', { n: A.sampleNo(s) }))}</div></td>
          <td>${esc(A.srcOf(s).map(A.srcLabel).join(' · ') || SX(s, 'psrc'))}<div class="dim">${esc(A.formLabel(D.c.sform[s]))}</div></td><td><div class="clamp c2">${esc(SV().treatText(s))}</div></td><td>${propsOf(s)}</td>
          <td><a class="clamp c2" href="${A.paperHref(D.c.sp[s])}">${esc(PX(D.c.sp[s], 'title'))}</a><div class="dim">${esc(D.doi[D.c.sp[s]])}</div></td></tr>`).join('')}</tbody></table></div></div></div>`;
    el.querySelectorAll('[data-bks]').forEach((x) => { x.onchange = () => { if (x.checked) BK.sel.add(+x.dataset.bks); else BK.sel.delete(+x.dataset.bks); }; });
    $('bk-all').onchange = (e) => { el.querySelectorAll('[data-bks]').forEach((x) => { x.checked = e.target.checked; if (x.checked) BK.sel.add(+x.dataset.bks); else BK.sel.delete(+x.dataset.bks); }); };
    $('bk-cmp').onclick = () => { const s = [...BK.sel]; if (s.length < 2 || s.length > 6) { toast(t('bk_need')); return; } const h = new URLSearchParams(); s.forEach((x) => h.append('s', A.sampleKey(x))); location.hash = '#/compare?' + h; };
    $('bk-rm').onclick = () => { if (!BK.sel.size) return; A.basketRemove([...BK.sel]); BK.sel.clear(); renderBasket(); };
    $('bk-clear').onclick = () => { if (!confirm(t('bk_confirm_clear', { n: fmt(ss.length) }))) return; A.basketClear(); BK.sel.clear(); toast(t('bk_cleared')); renderBasket(); };
    const vals = () => ss.flatMap((s) => { const out = []; for (let i = D.vFirst[s]; i < D.vFirst[s + 1]; i++) out.push(i); return out; });
    const papers = () => [...new Set(ss.map((s) => D.c.sp[s]))];
    const exp = async (kind, wide) => { const idx = vals(); if (!(await A.prepareChunks(idx.map((i) => A.chunkOf(4, i)), idx.length))) return;
      if (wide) await A.saveTable(A.wideTable(ss, idx), 'pdfdb_basket_samples', 'xlsx', [{ name: 'methods', rows: A.methodSheet(papers()) }]);
      else await A.saveTable(A.valueTable(idx), 'pdfdb_basket_values', kind, [{ name: 'methods', rows: A.methodSheet(papers()) }]); };
    $('bk-csv').onclick = () => exp('csv', false); $('bk-xlsx').onclick = () => exp('xlsx', false); $('bk-wide').onclick = () => exp('xlsx', true);
  }
  async function renderCompare(params) {
    const el = $('view-compare'), ss = params.getAll('s').map(A.sampleFromKey).filter((s) => s >= 0).slice(0, 6);
    redraw = null;
    if (!ss.length) { el.innerHTML = `<div class="wrap page"><div class="page-head"><h1>${esc(t('cmp_title'))}</h1></div><div class="card empty-state">${esc(t('cmp_empty'))} <a href="#/basket">${esc(t('cmp_back'))}</a></div></div>`; return; }
    await A.ensureSamples(ss); await A.ensurePapers(ss.map((s) => D.c.sp[s]));
    const C = D.c, vals = ss.map((s) => { const out = []; for (let i = D.vFirst[s]; i < D.vFirst[s + 1]; i++) out.push(i); return out; });
    await A.ensureValues(vals.flat());
    const props = [...new Set(vals.flat().map((i) => C.vp[i]))].sort((a, b) => a - b);
    const row = (label, f) => `<tr><td>${esc(label)}</td>${ss.map((s) => `<td>${f(s)}</td>`).join('')}</tr>`;
    const valCell = (k, c) => { const list = vals[k].filter((i) => C.vp[i] === c);
      return list.length ? `<ul>${list.map((i) => `<li><span class="val">${SV().valueHTML(i, true)}</span><div class="dim">${esc(VX(i, 'name'))}${VX(i, 'cond') ? ' · ' + esc(VX(i, 'cond')) : ''}</div><div class="dim">${esc(A.methodName(C.vm[i]))}</div></li>`).join('')}</ul>` : '<span class="dim">—</span>'; };
    el.innerHTML = `<div class="wrap page"><div class="crumbs"><a href="#/basket">${esc(t('bk_title'))}</a> / ${esc(t('cmp_title'))}</div>
      <div class="page-head"><h1>${esc(t('cmp_title'))}</h1><div class="actions"><button class="btn ghost small" type="button" id="cmp-csv">${esc(t('cmp_export_csv'))}</button><button class="btn ghost small" type="button" id="cmp-xlsx">${esc(t('cmp_export_xlsx'))}</button><a class="btn ghost small" href="#/basket">${esc(t('cmp_back'))}</a></div></div>
      <div class="card cmp-wrap"><table class="cmp"><thead><tr><th></th>${ss.map((s) => `<th><a class="strong" href="${A.sampleHref(s)}">${esc(A.sampleName(s))}</a></th>`).join('')}</tr></thead><tbody>
        ${row(t('cmp_paper'), (s) => `<a href="${A.paperHref(C.sp[s])}">${esc(clip(PX(C.sp[s], 'title'), 90))}</a><div class="dim">${esc(A.journalName(C.sp[s]))}</div>`)}
        ${row(t('d_psrc'), (s) => `${esc(A.srcOf(s).map(A.srcLabel).join(' · ') || '—')}<div class="dim">${esc(SX(s, 'psrc'))}</div>`)}
        ${row(t('d_pcat'), (s) => esc(cat(D.dict.pcat[C.scat[s]])))}
        ${row(t('d_pform'), (s) => `${esc(A.formLabel(C.sform[s]))}<div class="dim">${esc(SX(s, 'pform'))}</div>`)}
        ${row(t('d_pconc'), (s) => esc(SX(s, 'pconc') || '—'))}
        ${row(t('d_sys'), (s) => esc(cat(D.dict.sys[C.ssys[s]])))}
        ${row(t('d_ing'), (s) => esc(A.ingText(s) || t('d_none')))}
        ${row(t('col_treat'), (s) => `${esc(SV().treatText(s))}<div>${SV().typesHTML(s, 6)}</div>`)}
        <tr class="sec"><td colspan="${ss.length + 1}">${esc(t('cmp_values'))}</td></tr>
        ${props.map((c) => `<tr><td class="prop">${esc(A.propName(c))}</td>${ss.map((s, k) => `<td>${valCell(k, c)}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div></div>`;
    const table = () => [['', ...ss.map((s) => `${A.sampleName(s)} (${A.sampleKey(s)})`)], ['doi', ...ss.map((s) => D.doi[C.sp[s]])], ['title', ...ss.map((s) => PX(C.sp[s], 'title'))],
      ['protein_source_std', ...ss.map((s) => A.srcOf(s).map((c) => D.dict.src[c]).join(' | '))], ['protein_source', ...ss.map((s) => SX(s, 'psrc'))], ['protein_form', ...ss.map((s) => SX(s, 'pform'))],
      ['protein_conc', ...ss.map((s) => SX(s, 'pconc'))], ['ingredients', ...ss.map(A.ingText)], ['treatment', ...ss.map((s) => SX(s, 'treat'))],
      ['treatment_types', ...ss.map((s) => A.ttOf(s).map((c) => D.dict.tt[c]).join(' | '))],
      ...props.map((c) => [D.meta.props[c], ...ss.map((s, k) => vals[k].filter((i) => C.vp[i] === c).map((i) => `${VX(i, 'name')} = ${VX(i, 'vt')}${C.vo[i] & 1 ? '*' : ''}${VX(i, 'sd') ? ' ± ' + VX(i, 'sd') : ''} ${VX(i, 'unit')}${VX(i, 'cond') ? ' [' + VX(i, 'cond') + ']' : ''}`).join(' | '))])];
    $('cmp-csv').onclick = () => A.saveTable(table(), 'pdfdb_compare', 'csv');
    $('cmp-xlsx').onclick = () => A.saveTable(table(), 'pdfdb_compare', 'xlsx');
  }

  // ================================================================ 论文页、样品页 ==
  function methodsHTML(p, only) {
    const ms = (PX(p, 'methods') || []).filter((m) => !only || only.has(m[0]));
    return ms.length ? `<div class="method-list">${ms.map((m) => `<div class="method-item"><div class="head"><span class="id">${esc(m[0])}</span><b>${esc(m[1] >= 0 ? A.propName(m[1]) : '')}</b><span class="chip brand">${esc(A.methodName(m[2]))}</span>
      ${m[6] ? `<span class="dim">${esc(t('n_values', { n: m[6] }))}</span>` : ''}</div>${SV().summaryHTML(m)}${m[5] ? `<div class="dim" style="margin-top:4px">${esc(t('p_applies'))}: ${esc(m[5])}</div>` : ''}</div>`).join('')}</div>`
      : `<div class="dim">${esc(t('unextracted_note'))}</div>`;
  }
  async function renderPaper(params) {
    const el = $('view-paper'), raw = params.get('doi') || '', p = D.doiIndex.get(raw) ?? D.doiLower.get(raw.toLowerCase());
    redraw = null;
    if (p === undefined) { el.innerHTML = `<div class="wrap page"><div class="card empty-state">${esc(t('p_notfound'))}</div></div>`; return; }
    await A.loadChunk(A.chunkOf(0, p));
    const C = D.c, s0 = D.sFirst[p], s1 = D.sFirst[p + 1], nVal = D.vFirst[s1] - D.vFirst[s0];
    let nModel = 0;
    for (let i = D.vFirst[s0]; i < D.vFirst[s1]; i++) nModel += C.vo[i] & 1;
    const ms = PX(p, 'methods') || [], ss = [];
    for (let s = s0; s < s1; s++) ss.push(s);
    el.innerHTML = `<div class="wrap page"><div class="crumbs"><a href="#/">${esc(t('nav_home'))}</a> / <a href="#/search">${esc(t('nav_search'))}</a> / ${esc(t('f_paper'))}</div>
      <div class="page-head"><div><h1>${esc(PX(p, 'title'))}</h1><div class="meta"><i>${esc(A.journalName(p))}</i> · <a href="${A.doiHref(p)}" target="_blank" rel="noopener">${esc(D.doi[p])}</a></div>
        <div class="meta">${esc(t('n_samples', { n: fmt(s1 - s0) }))} · ${esc(t('n_values', { n: fmt(nVal) }))}${nModel ? ` · ${esc(t('o_model'))} ${fmt(nModel)}` : ''}</div></div>
        <div class="actions"><a class="btn small" href="${hrefSearch({ paper: D.doi[p] })}">${esc(t('p_in_search'))}</a><button class="btn ghost small" type="button" id="p-basket">${ic('cart')}${esc(t('pp_basket'))}</button>
          <button class="btn ghost small" type="button" id="p-csv">${ic('download')}CSV</button><button class="btn ghost small" type="button" id="p-xlsx">Excel</button>
          <a class="btn ghost small" href="${A.doiHref(p)}" target="_blank" rel="noopener">${esc(t('open_doi'))}</a></div></div>
      <div class="two-col"><section class="card"><div class="card-head"><div><h3>${esc(t('p_methods', { n: ms.length }))}</h3><div class="sub">${esc(t('p_methods_sub'))}</div></div></div><div class="card-body">${methodsHTML(p)}</div></section>
        <section class="card"><div class="card-head"><h3>${esc(t('p_samples'))} (${fmt(s1 - s0)})</h3></div><div class="card-body"><div class="mini-wrap"><table class="mini"><thead><tr><th>#</th><th>${esc(t('col_sample'))}</th><th>${esc(t('col_protein'))}</th><th>${esc(t('col_treat'))}</th><th>${esc(t('p_n_values'))}</th></tr></thead>
          <tbody>${ss.map((s) => `<tr><td class="tnum">${A.sampleNo(s)}</td><td><a class="strong" href="${A.sampleHref(s)}">${esc(A.sampleName(s))}</a><div class="dim clamp c2">${esc(SX(s, 'desc'))}</div></td>
            <td>${esc(A.srcOf(s).map(A.srcLabel).join(' · ') || SX(s, 'psrc'))}<div class="dim">${esc(A.formLabel(C.sform[s]))}</div></td><td><div class="clamp c3">${esc(SV().treatText(s))}</div><div>${SV().typesHTML(s, 4)}</div></td><td class="tnum">${fmt(D.vFirst[s + 1] - D.vFirst[s])}</td></tr>`).join('')}</tbody></table></div></div></section></div></div>`;
    const idx = [];
    for (let i = D.vFirst[s0]; i < D.vFirst[s1]; i++) idx.push(i);
    const dl = async (kind) => { await A.ensureValues(idx); await A.saveTable(A.valueTable(idx), 'pdfdb_' + D.doi[p].replace(/[^A-Za-z0-9]+/g, '_'), kind, [{ name: 'methods', rows: A.methodSheet([p]) }]); };
    $('p-csv').onclick = () => dl('csv'); $('p-xlsx').onclick = () => dl('xlsx');
    $('p-basket').onclick = () => A.basketAdd(ss);
  }
  async function renderSample(params) {
    const el = $('view-sample'), raw = params.get('doi') || '', p = D.doiIndex.get(raw) ?? D.doiLower.get(raw.toLowerCase()), n = parseInt(params.get('n'), 10);
    const s = p === undefined ? -1 : A.sampleFromKey(D.doi[p] + '~' + n);
    redraw = null;
    if (s < 0) { el.innerHTML = `<div class="wrap page"><div class="card empty-state">${esc(t('s_notfound'))}</div></div>`; return; }
    await A.loadChunk(A.chunkOf(2, s)); await A.loadChunk(A.chunkOf(0, p));
    const C = D.c, vals = [];
    for (let i = D.vFirst[s]; i < D.vFirst[s + 1]; i++) vals.push(i);
    await A.ensureValues(vals);
    const mids = new Set(vals.map((i) => VX(i, 'mid')).filter(Boolean)), steps = SX(s, 'steps'), ings = SX(s, 'ings');
    const kv = (k, v) => (v ? `<dt>${esc(t(k))}</dt><dd>${v}</dd>` : '');
    el.innerHTML = `<div class="wrap page"><div class="crumbs"><a href="#/">${esc(t('nav_home'))}</a> / <a href="${A.paperHref(p)}">${esc(clip(PX(p, 'title'), 80))}</a> / ${esc(t('sample_n', { n: A.sampleNo(s) }))}</div>
      <div class="page-head"><div><h1>${esc(A.sampleName(s))}</h1><div class="meta"><a href="${A.paperHref(p)}">${esc(PX(p, 'title'))}</a></div><div class="meta"><i>${esc(A.journalName(p))}</i> · <a href="${A.doiHref(p)}" target="_blank" rel="noopener">${esc(D.doi[p])}</a></div></div>
        <div class="actions"><button class="btn small" type="button" id="s-bk">${ic('cart')}${esc(t(A.basketHas(s) ? 'b_remove' : 'b_add'))}</button><button class="btn ghost small" type="button" id="s-csv">${ic('download')}CSV</button><button class="btn ghost small" type="button" id="s-xlsx">Excel</button>
          <a class="btn ghost small" href="${A.paperHref(p)}">${esc(t('paper_page'))}</a><a class="btn ghost small" href="${A.doiHref(p)}" target="_blank" rel="noopener">${esc(t('open_doi'))}</a></div></div>
      <div class="two-col"><section class="card"><div class="card-head"><h3>${esc(t('s_info'))}</h3></div><div class="card-body"><dl class="kv">
          ${kv('d_desc', esc(SX(s, 'desc')))}
          ${kv('d_psrc', `${esc(SX(s, 'psrc') || '—')}${A.srcOf(s).length ? '<div>' + A.srcOf(s).map((c) => `<a class="chip brand" href="${hrefSearch({ src: D.dict.src[c] })}">${esc(A.srcLabel(c))}</a>`).join('') + '</div>' : ''}`)}
          ${kv('d_pcat', esc(cat(D.dict.pcat[C.scat[s]])))}
          ${kv('d_pform', `${esc(SX(s, 'pform') || '—')}${C.sform[s] ? ` <span class="chip">${esc(A.formLabel(C.sform[s]))}</span>` : ''}`)}
          ${kv('d_pconc', esc(SX(s, 'pconc')))}${kv('d_sys', esc(cat(D.dict.sys[C.ssys[s]])))}
          ${kv('d_ing', ings.length ? ings.map(([nn, c, a]) => `<div>${esc(nn)} <span class="dim">(${esc(cat(c))}${a ? ', ' + esc(a) : ''})</span></div>`).join('') : esc(t('d_none')))}
          ${kv('d_steps', steps.length ? `<ol class="steps">${steps.map(([m, c, ty, pr]) => `<li><b>${esc(m)}</b> <span class="dim">${esc(cat(c))}</span>${ty ? '<div>' + ty.split(' | ').map((x) => `<a class="chip" href="${hrefSearch({ tt: x })}">${esc(zh(x))}</a>`).join('') + '</div>' : ''}${pr ? `<div class="dim">${esc(pr)}</div>` : ''}</li>`).join('')}</ol>` : esc(t('d_untreated')))}
        </dl></div></section>
        <section class="card"><div class="card-head"><div><h3>${esc(t('s_methods'))}</h3><div class="sub">${esc(t('p_methods_sub'))}</div></div></div><div class="card-body">${methodsHTML(p, mids)}</div></section></div>
      <section class="card mt"><div class="card-head"><h3>${esc(t('s_values', { n: fmt(vals.length) }))}</h3></div><div class="card-body"><div class="mini-wrap"><table class="mini"><thead><tr><th>${esc(t('col_prop'))}</th><th>${esc(t('col_measure'))}</th><th>${esc(t('col_value'))}</th><th>${esc(t('col_method'))}</th><th>${esc(t('col_source'))}</th></tr></thead>
        <tbody>${vals.map((i) => `<tr><td class="prop">${esc(A.propName(C.vp[i]))}</td><td>${esc(VX(i, 'name'))}</td><td class="val">${SV().valueHTML(i, true)}</td><td>${SV().methodHTML(i, false)}</td><td>${SV().sourceHTML(i, false)}</td></tr>`).join('')}</tbody></table></div></div></section></div>`;
    $('s-bk').onclick = () => { if (A.basketHas(s)) A.basketRemove([s]); else A.basketAdd([s]); $('s-bk').innerHTML = ic('cart') + esc(t(A.basketHas(s) ? 'b_remove' : 'b_add')); };
    const dl = async (kind) => A.saveTable(A.valueTable(vals), 'pdfdb_' + A.sampleKey(s).replace(/[^A-Za-z0-9]+/g, '_'), kind, [{ name: 'methods', rows: A.methodSheet([p]) }]);
    $('s-csv').onclick = () => dl('csv'); $('s-xlsx').onclick = () => dl('xlsx');
  }

  // ================================================================ 共建数据库 ==
  // 12-22 导师：最显眼的地方放共建途径——湿实验的人用 DeepSeek 等 AI 助手整理数据，经 GitHub 提交审核后并入总库，贡献者在网站和 GitHub 展示
  const REPO_URL = 'https://github.com/dzjxzyd/Protein-Database_Functionality';
  const FORM_URL = REPO_URL + '/issues/new?template=data_submission.yml';
  async function renderContribute() {
    const el = $('view-contribute'), ver = document.querySelector('meta[name="data-version"]')?.content || '';
    const steps = [1, 2, 3, 4].map((k) => `<li class="card"><span class="ct-n">${k}</span><b>${esc(t('ct_s' + k))}</b><p>${t('ct_s' + k + '_d').split('{FORM}').join(FORM_URL)}</p></li>`).join('');
    el.innerHTML = `<div class="wrap page"><div class="page-title">${ic('people')}<h1>${esc(t('ct_title'))}</h1></div><p class="page-sub">${esc(t('ct_lead'))}</p>
      <ol class="ct-steps mt">${steps}</ol>
      <section class="card mt"><div class="card-head"><h3>${esc(t('ct_prompt_h'))}</h3></div><div class="card-body"><p class="hint" style="margin-top:0">${esc(t('ct_prompt_d'))}</p>
        <div class="ct-actions"><button class="btn" type="button" id="ct-copy">${ic('copy')}${esc(t('ct_copy'))}</button>
          <a class="btn ghost" href="https://chat.deepseek.com/" target="_blank" rel="noopener">${esc(t('ct_open_ds'))} ↗</a>
          <a class="btn ghost" href="${FORM_URL}" target="_blank" rel="noopener">${esc(t('ct_form'))} ↗</a>
          <a class="btn ghost" href="contribute/example_submission.json" target="_blank" rel="noopener">${esc(t('ct_example'))}</a></div>
        <pre class="ct-prompt" id="ct-prompt">${esc(t('loading'))}</pre></div></section>
      <div class="grid-2 mt"><section class="card"><div class="card-head"><h3>${esc(t('ct_what_h'))}</h3></div><div class="card-body ct-text">${t('ct_what')}</div></section>
        <section class="card"><div class="card-head"><h3>${esc(t('ct_review_h'))}</h3></div><div class="card-body ct-text">${t('ct_review')}</div></section></div>
      <section class="card mt"><div class="card-head"><h3>${esc(t('ct_people_h'))}</h3></div><div class="card-body ct-text" id="ct-people">${esc(t('loading'))}</div></section>
      <p class="hint mt">${t('ct_agents')}</p></div>`;
    let prompt = '';
    try {
      const r = await fetch('contribute/PROMPT.md?v=' + ver, { cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      prompt = await r.text();
      $('ct-prompt').textContent = prompt;
    } catch (e) { $('ct-prompt').textContent = t('ct_prompt_fail'); }
    $('ct-copy').onclick = async () => { if (prompt && await A.copyText(prompt)) toast(t('copied')); };
    try {
      const r = await fetch('contributors.json?v=' + ver, { cache: 'no-cache' });
      const c = await r.json();
      const who = (list) => list.map((p) => `<li><b>${esc(p.name)}</b>${p.affiliation ? ' · ' + esc(p.affiliation) : ''}${p.orcid ? ` · <a href="https://orcid.org/${esc(p.orcid)}" target="_blank" rel="noopener">ORCID</a>` : ''}${p.contribution ? ' — ' + esc(p.contribution) : ''}</li>`).join('');
      $('ct-people').innerHTML = `<p><b>${esc(t('ct_team'))}</b></p><ul>${who(c.team || [])}</ul><p><b>${esc(t('ct_contrib'))}</b></p>`
        + ((c.contributors || []).length ? `<ul>${who(c.contributors)}</ul>` : `<p class="dim">${esc(t('ct_none'))}</p>`);
    } catch (e) { $('ct-people').textContent = t('ct_prompt_fail'); }
  }

  A.pages = { renderHome, renderContribute, renderProps, renderBrowse, renderStats, renderProperty, renderDownload, renderHelp, renderChangelog, renderBasket, renderCompare, renderPaper, renderSample };
})();
