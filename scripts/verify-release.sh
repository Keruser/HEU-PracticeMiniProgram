#!/usr/bin/env bash
# Check a pre-signed APK without exposing a signing key to CI.
set -euo pipefail
file="${1:?Usage: scripts/verify-release.sh /path/to/application.apk}"
manifest=release/manifest.json
version="$(jq -er .version "$manifest")"
package="$(jq -er .applicationId "$manifest")"
hash="$(jq -er .sha256 "$manifest")"
certificate="$(jq -er .certificateSha256 "$manifest")"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && "$hash" =~ ^[0-9a-f]{64}$ ]]
grep -Fq "android:versionName=\"$version\"" android/src/main/AndroidManifest.xml
printf '%s  %s\n' "$hash" "$file" | sha256sum --check
[[ "$(git hash-object "$file")" == "$(jq -er .blob "$manifest")" ]]
if [[ -n "${ANDROID_HOME:-}" ]]; then
  export PATH="$ANDROID_HOME/build-tools/${ANDROID_BUILD_TOOLS:-35.0.0}:$PATH"
fi
signer=(apksigner)
if [[ -n "${APKSIGNER_CLASSPATH:-}" ]]; then
  signer=(java -cp "$APKSIGNER_CLASSPATH" com.android.apksigner.ApkSignerTool)
fi
zipalign -c 4 "$file"
certs="$("${signer[@]}" verify --print-certs "$file")"
[[ "$(awk '/^Signer #1 certificate SHA-256 digest:/ {print $NF}' <<< "$certs")" == "$certificate" ]]
info="$(aapt dump badging "$file")"
grep -Fq "package: name='$package'" <<< "$info"
grep -Fq "versionName='$version'" <<< "$info"
python3 scripts/prepare.py
python3 - "$file" <<'PY'
from pathlib import Path
import sys
from zipfile import ZipFile

with ZipFile(sys.argv[1]) as archive:
    bundled = {name for name in archive.namelist() if name.startswith("assets/")}
    expected = {str(p.relative_to("build")) for p in Path("build/assets").rglob("*") if p.is_file()}
    if expected != bundled:
        raise SystemExit("Unexpected or missing assets")
    for name in sorted(expected):
        if archive.read(name) != (Path("build") / name).read_bytes():
            raise SystemExit(f"Different asset: {name}")
    print(f"Verified all {len(expected)} bundled assets")
PY
