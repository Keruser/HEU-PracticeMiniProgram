# 构建与升级

## 准备环境

以下命令在项目根目录执行。使用 Linux、Bash、Python 3.10+、Node.js 20+、JDK 17、zip、unzip 和 Android SDK。默认选择 Android 35 平台和 Build Tools 35.0.0。设备最低要求为 API 26，清单目标为 API 34。

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "platforms;android-35" "build-tools;35.0.0"
python3 scripts/prepare.py
node tests/check.js
bash scripts/build.sh debug
```

SDK 已安装时可跳过 sdkmanager。使用其他版本时设置 `ANDROID_PLATFORM` 和 `ANDROID_BUILD_TOOLS`。脚本用 javac 和 d8 编译 Java，通过 aapt2 打包资源，最后用 zipalign 对齐并按构建模式选择是否签名。每次都会重新生成资源和运行测试。输出目录为 `build/apk/`。

| 参数 | 应用 ID | 签名与用途 |
| --- | --- | --- |
| `debug` | `org.study.shizheng.quiz.dev` | 自动创建或复用本机的开发密钥，供开发测试 |
| `unsigned` | `org.study.shizheng.quiz.personal` | 生成对齐的未签名包，签名后方可安装 |
| `standalone` | `org.study.shizheng.quiz.personal` | 使用自行提供的独立版密钥 |
| `upgrade` | `org.study.shizheng.quiz` | 使用 v1.2.1 等旧版的原签名 |

默认执行 `unsigned`。开发密钥在 `$XDG_DATA_HOME/heu-practice/debug.p12`，未设置 XDG_DATA_HOME 时使用 `~/.local/share/heu-practice/debug.p12`。它使用公开测试口令，仅限开发。独立版和旧版覆盖包均不会自动生成签名。

## 保留旧版数据

如果旧版是自己在 Ubuntu 上打包的，请保留旧目录。原构建脚本默认将签名保存在旧工程下的 `build/study.p12` 和 `build/study.pass`。切勿公开这些文件。

```bash
old="$HOME/旧工程/StudyQuiz/build"
KEY_FILE="$old/study.p12" PASS_FILE="$old/study.pass" bash scripts/build.sh upgrade
```

将路径换成原工程实际位置。可用下面两条命令核对新旧证书的 SHA-256 指纹。

```bash
signer="$ANDROID_HOME/build-tools/35.0.0/apksigner"
"$signer" verify --print-certs "$old/StudyQuiz.apk"
"$signer" verify --print-certs build/apk/*-upgrade.apk
```

确认包名与签名相同，再将生成的升级 APK 传到手机。若提示应用冲突、要求删除原版或显示新安装，请取消并核对包名、版本及签名。覆盖升级沿用原有 WebView 地址和 `study-2026-v2` 存储键。旧版未完成的大题题单可点「沿用题单」继续。

v1.3.0 起可在「我的 → 学习数据备份」导出 JSON。更换包名时可以手动迁移。恢复会替换学习记录，操作前请先另存当前数据。旧版若缺少备份功能也缺少原签名，请保留原应用。

## 校验公开安装包

从同一 Release 下载 APK 和 `SHA256SUMS`，在两个文件所在目录执行 `sha256sum -c SHA256SUMS`。使用 SDK 的 `apksigner verify --verbose --print-certs` 查看安装包签名。

v1.3.1 独立体验版的签名证书 SHA-256 指纹为 `043f990ff93bead1982a08e598d560bd529bd50b7c006d46c4c5834627515725`。公开代码不含私钥。自行签名的构建不一定能覆盖已安装的公开体验版。
