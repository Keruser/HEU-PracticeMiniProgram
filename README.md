# HEU-PracticeMiniProgram · 哈工程思政刷题

[![Android 构建与测试](https://github.com/Keruser/HEU-PracticeMiniProgram/actions/workflows/android.yml/badge.svg?branch=main)](https://github.com/Keruser/HEU-PracticeMiniProgram/actions/workflows/android.yml)

面向哈工程《习近平新时代中国特色社会主义思想概论》等课程的个人复习工具。Android 应用内置 **748 道不重复的客观题、76 道简答与论述题**，日常刷题、背诵和错题复习都可离线使用。项目由学习者维护，与学校官方无隶属关系。

**当前源码为 v1.4.0，已恢复济海湾专题。** 如需这一版，请[从源码构建](docs/BUILD.md#保留旧版数据)。已发布的 v1.3.1 独立版仍为 567 道客观题，不含济海湾专题。

[下载 v1.3.1 独立版 APK](https://github.com/Keruser/HEU-PracticeMiniProgram/releases/download/v1.3.1/HEU-PracticeMiniProgram-v1.3.1.apk) · [最新发布与校验文件](https://github.com/Keruser/HEU-PracticeMiniProgram/releases/latest) · [本地构建](docs/BUILD.md) · [更新记录](CHANGELOG.md) · [提交题目纠错](https://github.com/Keruser/HEU-PracticeMiniProgram/issues/new?template=question.md)

<p align="center">
  <img width="31%" src="docs/images/home.png" alt="练习首页和题库切换">
  <img width="31%" src="docs/images/practice.png" alt="选项打乱后，按当前字母显示多选题的误选和漏选">
  <img width="31%" src="docs/images/outline.png" alt="自选背诵清单和个人重点提纲">
</p>

## 济海湾专题

在 v1.4.0 首页点 **济海湾专题 → 分章练习**，选择全部章节或单章，再点「开始练习」。按章节显示练习进度。也可以在「题库 → 济海湾」中按章、题型或关键词查题。

题干上方标出章节与原题号。提交后点「查看原题」核对资料原文和当前页面的答案。以第十四章第 11 题为例，资料按 BCD 标注答案，题库 G118 的默认顺序对应 ABC。应用按选项内容将两者关联，开启乱序后判分、回顾和 AI 提示仍使用当次的屏幕顺序。

## 安装与更新

1. 使用 Android 8.0 或以上的设备。自编译用户按[构建说明](docs/BUILD.md)生成对应版本。需要独立体验版时，在 [Releases](https://github.com/Keruser/HEU-PracticeMiniProgram/releases) 打开对应版本，从 **Assets** 下载以 `.apk` 结尾的安装包。
2. 在手机上打开安装包。v1.3.1 的桌面名称为「思政刷题·独立」。首次打开即可练习，无需注册或填写 API Key。
3. 首页默认显示 276 道核心题。点「切换题库」可选「全部题库」或单独进入雨课堂、十五五纲要等专题。

> [!IMPORTANT]
> 公开版包名为 `org.study.shizheng.quiz.personal`，与原包 `org.study.shizheng.quiz` 各自保存数据。**原版用户请保留旧应用，不要卸载或清除存储。** v1.2.1 自编译用户若想保留原记录，请使用原签名[构建覆盖更新包](docs/BUILD.md#保留旧版数据)。支持导出备份的版本可从「我的 → 学习数据备份」迁移。恢复前请先备份当前记录。

## 使用方式

- **刷题与复习**　可按顺序、随机、题型或专题练习，也可以计时模拟考试。多选题手动提交，交卷后能逐题回看。错题连续答对两次后移出待复习列表。
- **打乱选项**　在「刷题设置」打开，下一轮生效。多选题会标出误选和漏选。AI 解析和新版答题回顾使用本次屏幕上的顺序。原卷图片保留原排版，查证时请对照选项文字。
- **大题背诵**　在「背诵」勾选要背的题。其余题目可随时查阅。点铅笔编辑个人提纲，或从参考答案选词设置挖空。取消勾选会保留提纲和熟练度。
- **可选 AI**　在「我的 → AI 助手设置」配置自己的 DeepSeek API Key，可按需请求错题解析、口诀或默写批改。详见[数据与隐私](#数据与隐私)。

## 内置题库

| 题库 | 单选 | 多选 | 判断 | 合计 |
| --- | ---: | ---: | ---: | ---: |
| 习思想概论 G | 128 | 99 | 19 | 246 |
| 法治思想 F | 10 | 10 | 10 | 30 |
| 雨课堂习题 Y | 53 | 52 | 1 | 106 |
| 十五五纲要 W | 18 | 11 | 11 | 40 |
| 补充练习 S | 71 | 13 | 61 | 145 |
| 济海湾专题 J（含共享题） | 87 | 57 | 42 | 186 |
| **去重合计** | **363** | **241** | **144** | **748** |

济海湾专题涵盖 14 章。其中 4 道单选题与雨课堂重复，1 道多选题与习思想概论重复，因此实际新增 181 道。共享题沿用原题号、错题记录、收藏和进度。

核心题库由 G 和 F 组成。另收录 14 章 76 道简答与论述题及 4 道待核题，均不参与上述客观题计分。补充练习使用参考答案。如有分歧，请对照教材、授课要求和原卷。可按题号[反馈问题](CONTRIBUTING.md)。

## 本地运行

使用 Python 3.10+ 和 Node.js 20+。生成资源和运行测试只用标准库，无需安装 npm 依赖。

```bash
git clone https://github.com/Keruser/HEU-PracticeMiniProgram.git
cd HEU-PracticeMiniProgram
python3 scripts/prepare.py
node tests/check.js
python3 -m http.server 8080 --bind 127.0.0.1 --directory build/assets
```

在浏览器打开 [本地预览](http://127.0.0.1:8080/)。浏览器和手机各自保存进度，Android 文件选择器仅在应用中可用。具备 Android SDK 的 Linux 环境可用 `bash scripts/build.sh debug` 生成开发版。

| 路径 | 内容 |
| --- | --- |
| [android/src/main](android/src/main) | Java 容器、文件备份接口、清单和图标 |
| [web](web) | 练习界面、判分逻辑、背诵和 AI 请求 |
| [data](data) | 客观题、济海湾分章题、简答与论述题、原卷截图 |
| [scripts](scripts) | 静态资源生成与 APK 构建 |
| [tests](tests) | 题库校验、乱序解析、进度迁移和离线模拟测试 |
| [release](release) | 版本清单与发布说明，详见[发布流程](docs/RELEASE.md) |

## 数据与隐私

答题记录、提纲、缓存和 AI 配置保存在本机的 WebView 本地存储中。备份 JSON 包含学习记录，不含 API Key、AI 配置和解析缓存。备份文件本身可读，请妥善保存。

连接测试和 AI 功能由用户触发，应用会把密钥及相应的题干、选项、答案、作答或默写内容发往设置中的 HTTPS 服务，可能产生 API 费用。只使用可信地址。AI 内容仅供参考。报告问题时请遵循[安全说明](SECURITY.md)。

## 许可与致谢

本项目的客观题引擎改编自 [reiqr/shiroha-quiz](https://github.com/reiqr/shiroha-quiz)。程序代码按 [GNU GPL v3](LICENSE) 发布。题库、原卷截图等学习资料的权利归各自权利人，程序许可证不代替资料的使用授权。上游代码版本、改动和资料来源见 [NOTICE.md](NOTICE.md)。
