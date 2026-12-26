# 参与贡献

## 反馈题目

请在 [Issues](https://github.com/Keruser/HEU-PracticeMiniProgram/issues) 提供题号、选项原文和可核实的依据。乱序后仅提供 A、B、C、D 不能唯一定位选项。涉及勘误时，请说明修改前后的答案和相关教材章节。

## 提交修改

1. 从最新的 `main` 新建分支。尽量将一次提交限定在一个目的，例如 `fix: 修复乱序回顾` 或 `docs: 补充题库说明`。
2. 修改源文件。界面和业务逻辑位于 `web/`，原生代码位于 `android/src/main/`。不要改动生成的 `build/` 内容。题库字段见 [data/README.md](data/README.md)。
3. 运行 `python3 scripts/prepare.py` 和 `node tests/check.js`。改动原生代码时请执行 `bash scripts/build.sh debug`。修复逻辑问题时加入能覆盖原场景的测试。
4. 在 PR 中写清改动原因、验证结果以及对现有用户数据的影响。界面改动可附去除个人信息的截图。

请保留上游许可信息。提交代码时遵循仓库的 GPL v3 许可。只提交有权分享的题目或图片，不提交 APK、签名文件、API Key、用户备份和原始课程文档。
