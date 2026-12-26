# Android 发布流程

主分支和 PR 使用 [Android 工作流](../.github/workflows/android.yml) 在干净环境中生成资源、运行测试并编译未签名 APK。发布作业仅在本仓库的 `main` 分支执行，触发方式为以 `release: v` 开头的推送提交或手动运行工作流。已存在的 Release 不会被覆盖。

## 1. 准备签名包

- 更新 `android/src/main/AndroidManifest.xml` 的版本名和版本码，补充 `CHANGELOG.md`、README 下载地址及 `release/v版本号.md`。
- 按[构建说明](BUILD.md)在本地签名。公开独立版使用 `standalone`，保留 `org.study.shizheng.quiz.personal`。开发版或自用升级包不可当作独立版发布。
- 保管好发布私钥及其口令。要原地更新已安装的版本，须确保签名兼容。v1.3.1 是已签名的独立体验包，仓库没有它的私钥。若无法延续签名，应明确说明迁移步骤和安装限制，避免用户卸载导致数据丢失。

## 2. 暂存公开 APK

下面示例需要已登录的 GitHub CLI、jq、Python 3 和 Android SDK。只上传准备公开的已签名 APK。先检查应用 ID、版本、证书和资源，不要上传签名文件或个人数据。

```bash
apk="$(realpath build/apk/HEU-PracticeMiniProgram-v1.3.1-standalone.apk)"
bt="$ANDROID_HOME/build-tools/35.0.0"
"$bt/apksigner" verify --print-certs "$apk"
"$bt/aapt" dump badging "$apk" | head -n 1
sha256sum "$apk"
git hash-object "$apk"
```

把版本名、应用 ID、Git 对象 ID、APK SHA-256 和证书 SHA-256 更新到 [manifest.json](../release/manifest.json)。校验脚本会逐一对比这些字段和 APK 内的所有网页、题库及图片文件。

```bash
set -eo pipefail
bash scripts/verify-release.sh "$apk"
blob="$(
  python3 - "$apk" <<'PY' | gh api --method POST repos/Keruser/HEU-PracticeMiniProgram/git/blobs --input - --jq .sha
import base64, json, pathlib, sys
data = pathlib.Path(sys.argv[1]).read_bytes()
print(json.dumps({"encoding": "base64", "content": base64.b64encode(data).decode()}))
PY
)"
test "$blob" = "$(jq -r .blob release/manifest.json)"
```

以上命令将公开安装包暂存为 Git 对象，不将二进制文件提交到主分支目录。未引用的 Git 对象可能被清理，请在发版前完成暂存并保留签名包的本地副本。

## 3. 发布与复核

1. 检查待提交改动和版本清单。按项目流程合入 `main`。可使用 `release: v1.3.1 Android 独立版` 这样的版本提交标题，也可在 GitHub Actions 页手动运行 Android 工作流。
2. 构建通过后，发布作业获取签名包并复核摘要、证书、应用信息和静态资源，再将 APK 与 `SHA256SUMS` 附到对应的 GitHub Release。签名私钥始终留在发布者本地。
3. 核对标签指向的提交、Release 说明、附件大小及 SHA-256。若暂存对象已经清理，请用同一签名包重新执行暂存步骤后重跑。若已发布版本有误，请递增版本并另发修复版。
