# 题库维护

`questions.json` 包含客观题和待核题。`essays.json` 包含章节、题干、分段答案和可选参考提纲。

- 题目 ID 与已有错题、收藏和提纲关联。不要重排编号或将旧 ID 分配给其他题。
- 客观题的 `options[].key` 和 `answerKeys` 始终使用原始选项键。`answerText` 必须与正确选项原文一致。屏幕上的乱序字母仅用于展示和当轮解析。
- `proof` 和 `proof2` 存放原卷相对路径，如 `proof/G015_5.jpg`。原图以 JPEG 保存，按类别收纳在 `proof/theory.zip`、`proof/law.zip`、`proof/supplement.zip` 和 `proof/review.zip`。压缩包内直接放文件，文件名使用字母、数字、下划线或连字符，扩展名为 `.jpg`。
- 待核题放在 `review` 中，不参与计分。简答题用 `chapterId` 关联章节。用户提纲和关键词独立保存。
- 在仓库根目录执行 `python3 scripts/prepare.py`，检查引用和文件名后生成离线资源。再执行 `node tests/check.js`。如果题量变化，请同步核对测试中的数量断言与 README 的统计表。
