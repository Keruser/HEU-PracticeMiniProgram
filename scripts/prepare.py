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


def add_jihaiwan(bank):
    """Bind original chapter positions to stable IDs without duplicating learning records."""
    topic = json.loads((DATA / "jihaiwan.json").read_text(encoding="utf-8"))
    by_id = {q["id"]: q for q in bank["questions"]}
    labels = {"single": "单选题", "multiple": "多选题", "judge": "判断题"}
    chapters = set()
    for chapter in topic["chapters"]:
        ch = chapter["ch"]
        if ch in chapters or not chapter["questions"]:
            raise ValueError(f"Duplicate or empty chapter: {ch}")
        chapters.add(ch)
        for no, item in enumerate(chapter["questions"], start=1):
            qid, kind, answer = item["id"], item["type"], item["answer"]
            if item["no"] != no or kind not in labels or not item["question"].strip():
                raise ValueError(f"Invalid chapter entry: {ch}/{no}")
            if kind == "judge":
                if item["options"] or answer not in ("√", "×"):
                    raise ValueError(f"Invalid judgment: {qid}")
                texts, keys = ["正确", "错误"], ["A" if answer == "√" else "B"]
            else:
                texts, keys = item["options"], list(answer)
                if len(texts) != 4 or len(set(texts)) != 4 or not all(texts):
                    raise ValueError(f"Invalid options: {qid}")
                if not keys or keys != sorted(set(keys)) or not set(keys) <= set("ABCD"):
                    raise ValueError(f"Invalid answer: {qid}")
                if kind == "single" and len(keys) != 1:
                    raise ValueError(f"Expected one answer: {qid}")
            options = [dict(key=k, text=t) for k, t in zip("ABCD", texts)]
            correct = [o["text"] for o in options if o["key"] in keys]
            stem = re.sub(r"（\s*）", "（　）", item["question"])
            if qid.startswith("J"):
                if qid != f"J{ch:02d}{no:02d}" or qid in by_id:
                    raise ValueError(f"Unexpected or reused question ID: {qid}")
                q = dict(id=qid, type=kind, typeLabel=labels[kind], number=no,
                         group=topic["title"], question=stem, options=options,
                         answerKeys=keys, answerText=correct, proof=[], score=1,
                         sources=[[7, ch, ch, str(no)]], sourceText=topic["source"])
                if item.get("note"):
                    q["note"] = item["note"]
                by_id[qid] = q
                bank["questions"].append(q)
            else:
                q = by_id[qid]
                if ("jh" in q or q["type"] != kind or q["question"].split() != stem.split()
                        or sorted(o["text"] for o in q["options"]) != sorted(texts)
                        or sorted(q["answerText"]) != sorted(correct)):
                    raise ValueError(f"Conflicting shared question: {qid}")
            # Source letters (including shared IDs) are never stored as the learner's choices.
            key_by_text = {o["text"]: o["key"] for o in q["options"]}
            q["jh"] = dict(ch=ch, chapter=chapter["chapter"], title=chapter["title"], no=no,
                           stem=item["question"], options=item["options"], answer=answer,
                           order=[key_by_text[t] for t in texts])
    bank["meta"]["questionCount"] = len(by_id)
    bank["meta"]["sourceNote"] += "另收录《济海湾专题_分章考题》中的客观题。"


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
    add_jihaiwan(questions)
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
