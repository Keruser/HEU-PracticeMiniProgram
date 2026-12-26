# 题库维护

`questions.json` 保留原有客观题和待核题。`jihaiwan.json` 按章记录济海湾专题原题与答案。`essays.json` 包含章节、题干、分段答案和可选参考提纲。

- 题目 ID 与已有错题、收藏和提纲关联。不要重排编号或将旧 ID 分配给其他题。
- 客观题的 `options[].key` 和 `answerKeys` 始终使用原始选项键。`answerText` 必须与正确选项原文一致。屏幕上的乱序字母仅用于展示和当轮解析。
- `proof` 和 `proof2` 存放原卷相对路径，如 `proof/G015_5.jpg`。原图以 JPEG 保存，按类别收纳在 `proof/theory.zip`、`proof/law.zip`、`proof/supplement.zip` 和 `proof/review.zip`。压缩包内直接放文件，文件名使用字母、数字、下划线或连字符，扩展名为 `.jpg`。
- 待核题放在 `review` 中，不参与计分。简答题用 `chapterId` 关联章节。用户提纲和关键词独立保存。
- 在仓库根目录执行 `python3 scripts/prepare.py`，检查引用和文件名后生成离线资源。再执行 `node tests/check.js`。如果题量变化，请同步核对测试中的数量断言与 README 的统计表。

## 济海湾原题与判分

`jihaiwan.json` 的 `chapters[].questions[]` 按资料原题号 `no` 递增。`options` 按原文顺序保存，`answer` 为原文的英文字母或判断题的 √、×。第十四章第 13 题在资料中属于多选题，参考答案只有一项。保留该题型和答案，测试只对 J1413 接受这条校验警告。

构建时，`scripts/prepare.py` 将专题映射到同一套练习记录。新增题使用 `J章号题号`（各两位），如 `J0301`。共享题沿用原 ID，校验题干、题型、选项文本和答案一致性。题干相同但选项不同的题分开保留。

| 原题 | 共享 ID |
| --- | --- |
| 第七章第 1、3 题 | Y061、Y062 |
| 第十二章第 3、7 题 | Y020、Y025 |
| 第十四章第 11 题 | G118 |

生成的 `jh.order` 按原文顺序列出对应的题库选项键。练习中的 `session.orders` 存放当轮实际顺序，原文的 `jh.answer` 只用于核对资料。判断题按「正确」「错误」显示。改动共享题时同步核对两份数据，并执行 `node tests/check.js` 的全量测试。
