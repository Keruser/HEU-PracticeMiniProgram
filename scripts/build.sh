#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-3.0-only
# Build from the Java source and the same offline assets used by the web client.
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:-unsigned}"
case "$mode" in
  unsigned|debug|standalone|upgrade) ;;
  *) echo 'Usage: bash scripts/build.sh [unsigned|debug|standalone|upgrade]' >&2; exit 2 ;;
esac

sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
platform="${ANDROID_PLATFORM:-android-35}"
tools="${ANDROID_BUILD_TOOLS:-35.0.0}"
framework="${ANDROID_JAR:-$sdk/platforms/$platform/android.jar}"
[[ -f "$framework" ]] || { echo "Set ANDROID_HOME or ANDROID_JAR. Missing: $framework" >&2; exit 1; }
if [[ -n "$sdk" ]]; then
  export PATH="$sdk/build-tools/$tools:$PATH"
fi
compiler=(javac)
dex=(d8)
signer=(apksigner)
if [[ -n "${ECJ_JAR:-}" ]]; then compiler=(java -cp "$ECJ_JAR" org.eclipse.jdt.internal.compiler.batch.Main); fi
if [[ -n "${D8_JAR:-}" ]]; then dex=(java -cp "$D8_JAR" com.android.tools.r8.D8); fi
if [[ -n "${APKSIGNER_CLASSPATH:-}" ]]; then signer=(java -cp "$APKSIGNER_CLASSPATH" com.android.apksigner.ApkSignerTool); fi

main=android/src/main
source="$main/AndroidManifest.xml"
version="$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' "$source")"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Invalid version" >&2; exit 1; }
out="$PWD/build/apk"
mkdir -p "$out"
tmp="$(mktemp -d "$out/.build.XXXXXXXX")"
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/classes" "$tmp/dex"
manifest="$tmp/AndroidManifest.xml"
case "$mode" in
  debug)
    package=org.study.shizheng.quiz.dev
    label='思政刷题·开发'
    ;;
  standalone|unsigned)
    package=org.study.shizheng.quiz.personal
    label='思政刷题·独立'
    ;;
  upgrade)
    package=org.study.shizheng.quiz
    label='思政刷题'
    ;;
esac

if [[ "$mode" == "upgrade" ]]; then
  cp "$source" "$manifest"
else
  sed -e "s/package=\"org.study.shizheng.quiz\"/package=\"$package\"/" \
      -e 's/android:name="\.StudyActivity"/android:name="org.study.shizheng.quiz.StudyActivity"/' \
      -e "s|android:label=\"@string/app_name\"|android:label=\"$label\"|" "$source" > "$manifest"
fi
if [[ "$mode" == "standalone" || "$mode" == "upgrade" ]]; then
  if [[ ! -s "${KEY_FILE:-}" || ! -s "${PASS_FILE:-}" ]]; then
    echo 'Set KEY_FILE and PASS_FILE to existing files. No signing key will be generated.' >&2
    exit 1
  fi
fi
python3 scripts/prepare.py
node tests/check.js
"${compiler[@]}" -encoding UTF-8 -source 1.8 -target 1.8 -proc:none -classpath "$framework" \
  -d "$tmp/classes" "$main/java/org/study/shizheng/quiz/"*.java
"${dex[@]}" --min-api 26 --lib "$framework" --output "$tmp/dex" "$tmp/classes/org/study/shizheng/quiz/"*.class
aapt2 compile --dir "$main/res" -o "$tmp/resources.zip"
aapt2 link -o "$tmp/base.apk" -I "$framework" --manifest "$manifest" \
  -A build/assets "$tmp/resources.zip"
(cd "$tmp/dex" && zip -q ../base.apk classes.dex)
zipalign -f 4 "$tmp/base.apk" "$tmp/aligned.apk"
name="HEU-PracticeMiniProgram-v$version-$mode.apk"
if [[ "$mode" == unsigned ]]; then
  mv "$tmp/aligned.apk" "$tmp/$name"
else
  if [[ "$mode" == debug ]]; then
    # A local, non-production test identity shared across debug builds on this machine.
    KEY_FILE="${XDG_DATA_HOME:-$HOME/.local/share}/heu-practice/debug.p12"
    mkdir -p "$(dirname "$KEY_FILE")"
    if [[ ! -e "$KEY_FILE" ]]; then
      (umask 077; keytool -genkeypair -keystore "$KEY_FILE" -storetype PKCS12 \
        -alias debug -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=HEU Practice local debug" \
        -storepass android -keypass android)
    fi
    pass='pass:android'
  else
    pass="file:$PASS_FILE"
  fi
  "${signer[@]}" sign --ks "$KEY_FILE" --ks-pass "$pass" --v4-signing-enabled false \
    --out "$tmp/$name" "$tmp/aligned.apk"
  "${signer[@]}" verify --verbose --print-certs "$tmp/$name"
fi
zipalign -c 4 "$tmp/$name"
unzip -tq "$tmp/$name"
mv -f "$tmp/$name" "$out/$name"
echo "$out/$name"
