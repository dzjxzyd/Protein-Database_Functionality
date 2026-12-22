# Contributing to PDF · Protein Database of Functionality

PDF is built together with the community. If you have measured the functional properties of a food protein — in a
published article, a thesis or your own unpublished experiments — you can add them to the database. **No coding is
needed:** an AI assistant such as DeepSeek prepares the submission for you, and you submit it on GitHub.

Chinese version: [see below](#中文说明).

## Contribute data in four steps

1. **Prepare.** Have your article (PDF) or your data (tables, raw data) ready.
2. **Let an AI assistant format it.** Open the [Contribute page](https://dzjxzyd.github.io/Protein-Database_Functionality/#/contribute)
   and copy the prompt (also in [`contribute/PROMPT.md`](contribute/PROMPT.md)). Paste it into DeepSeek, ChatGPT, Claude or
   another assistant and attach your article or data. The assistant lists the values for you to check and writes the
   submission as JSON ([example](contribute/example_submission.json)).
3. **Submit.** Open the [Data submission form](https://github.com/dzjxzyd/Protein-Database_Functionality/issues/new?template=data_submission.yml)
   (a free GitHub account is needed), fill in your name and affiliation, paste the JSON and click **Create**.
4. **Review.** A bot checks the format and comments within a few minutes; if something is wrong, edit the issue and the
   check runs again. The maintainers then compare the values with the source and add accepted data to the next release.

You can check a file yourself before submitting: `python scripts/validate_submission.py my_data.json`.

## What happens to your data

- Accepted submissions are saved in [`contribute/accepted/`](contribute/accepted/) and merged into the database at the next
  release. They are marked `contributor-submitted` and carry your name.
- Every contributor is listed in [`contributors.json`](contributors.json), on the website and in the README.
- Contributed data are released under the same licence as the rest of the database
  ([CC BY-NC 4.0](LICENSE-DATA.md)). Submit only data you have the right to share.

## Other contributions

- **Corrections and questions:** open an issue with the DOI and the sample, or email the contacts in the README.
- **Code and website:** pull requests are welcome (see [Development](README.md#development)).

## For maintainers

1. Read the bot's comment on the submission issue; ask the contributor to fix errors.
2. Check the values against the article or the attached files.
3. Save the reviewed JSON as `contribute/accepted/<issue number>.json`, add the contributor to `contributors.json`, open a
   pull request that references the issue, and close the issue when it is merged.
4. Merge the accepted files into the database tables at the next release.

---

## 中文说明

PDF 欢迎大家一起共建。如果你测过食品蛋白质的功能特性（已发表论文、学位论文或未发表的实验数据都可以），就可以把数据加进数据库。**不需要会写代码**：用 DeepSeek 之类的 AI 助手整理好数据，再在 GitHub 上提交。

1. **准备**：论文 PDF，或者数据表、原始数据。
2. **让 AI 整理**：打开网站的[共建页面](https://dzjxzyd.github.io/Protein-Database_Functionality/#/contribute)，复制提示词（也在 [`contribute/PROMPT.md`](contribute/PROMPT.md)），连同论文或数据一起发给 DeepSeek、ChatGPT、Claude 等 AI 助手。它会先列出数值让你核对，再按数据库格式写成 JSON（[示例](contribute/example_submission.json)）。
3. **提交**：打开[数据提交表单](https://github.com/dzjxzyd/Protein-Database_Functionality/issues/new?template=data_submission.yml)（需要一个免费的 GitHub 账号），填姓名和单位，粘贴 JSON，点 **Create**。
4. **审核**：几分钟内机器人自动检查格式并回复；有错就编辑提交内容，检查会重新运行。之后维护者对照原文核对，通过的数据并入下一版数据库。

通过审核的数据标记为「贡献者提交」并署上你的名字；所有贡献者都会列在 [`contributors.json`](contributors.json)、网站和 README 上。贡献的数据与数据库其他部分同样以 [CC BY-NC 4.0](LICENSE-DATA.md) 发布，请只提交你有权分享的数据。
