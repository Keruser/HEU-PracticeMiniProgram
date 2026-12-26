#!/usr/bin/env python3
"""Prepare the offline WebView files using only the Python standard library."""
import json
import re
import shutil
import tempfile
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
BUILD = ROOT / "build"
OUTPUT = BUILD / "assets"
IMAGE_NAME = re.compile(r"[A-Za-z0-9_-]+\.jpg")


def read_bank(name):
    obj = json.loads((DATA / name).read_text(encoding="utf-8"))
    if not obj["questions"]:
        raise ValueError(f"Empty question bank: {name}")
    ids = [q["id"] for q in obj["questions"]]
    if len(ids) != len(set(ids)):
        raise ValueError(f"Duplicate question IDs: {name}")
    obj["meta"]["questionCount"] = len(ids)
    return obj


def make_js(folder, name, prefix, content):
    raw = json.dumps(content, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    (folder / name).write_text(f"{prefix}{raw};\n", encoding="utf-8")


def unpack_proofs(bank, output):
    required = {
        path
        for item in bank["questions"] + bank["review"]
        for field in ("proof", "proof2")
        for path in item.get(field, [])
    }
    found = set()
    (output / "proof").mkdir()
    for archive in sorted((DATA / "proof").glob("*.zip")):
        with ZipFile(archive) as images:
            for item in images.infolist():
                path = "proof/" + item.filename
                if not IMAGE_NAME.fullmatch(item.filename) or path in found or path not in required:
                    raise ValueError(f"Unsafe, unreferenced or duplicate image: {path}")
                if not 0 < item.file_size <= 8 * 1024 * 1024:
                    raise ValueError(f"Invalid image size: {path}")
                content = images.read(item)
                if not content.startswith(b"\xff\xd8\xff"):
                    raise ValueError(f"Expected JPEG: {path}")
                (output / path).write_bytes(content)
                found.add(path)
    if required != found:
        raise ValueError(f"Missing images: {sorted(required - found)[:5]}")
    return len(found)


def main():
    questions = read_bank("questions.json")
    essays = read_bank("essays.json")
    chapters = {c["id"] for c in essays["chapters"]}
    if len(chapters) != len(essays["chapters"]) or any(
        q["chapterId"] not in chapters for q in essays["questions"]
    ):
        raise ValueError("Check chapter IDs and essay references")
    essays["meta"]["chapterCount"] = len(chapters)
    BUILD.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=BUILD) as temp:
        stage = Path(temp) / "assets"
        stage.mkdir()
        for name in ("index.html", "study.css", "study.js", "hills.svg", "shiroha.js"):
            shutil.copyfile(ROOT / "web" / name, stage / name)
        license_text = (ROOT / "LICENSE").read_text(encoding="utf-8")
        (stage / "LICENSE.txt").write_text(license_text, encoding="utf-8")
        make_js(stage, "license.js", "window.licenseText=", license_text)
        make_js(stage, "question-bank.js", "window.questionBank = ", questions)
        make_js(stage, "essay-bank.js", "window.essayBank = ", essays)
        images = unpack_proofs(questions, stage)
        if OUTPUT.exists():
            shutil.rmtree(OUTPUT)
        stage.rename(OUTPUT)
    print(f"{len(questions['questions'])} graded, {len(questions['review'])} pending, "
          f"{len(essays['questions'])} essays, {images} screenshots -> build/assets")


if __name__ == "__main__":
    main()
