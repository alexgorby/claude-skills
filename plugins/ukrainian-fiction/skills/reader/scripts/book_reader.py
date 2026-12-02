"""Reader's diary for the "book" mode of the reader skill (book-reading.md).

The diary is the reader's memory in the reader's own words. Between calls it
travels verbatim, so the cutting and the assembling are done here, without a
model: the executor neither retells, nor shortens, nor fixes the entries.

Commands:
  clean   CHAPTER...                      print chapter text without service
                                          parts; what was cut goes to stderr
  task    --work DIR --chapter FILE --label N [--final] [--frame AGENT.md]
          or
  task    --work DIR --whole FILE... [--frame AGENT.md]
                                          build the next reader task in
                                          DIR/task-<label>.md (or task-whole.md)
  take    --work DIR --answer FILE --label N [--final]
                                          keep the raw answer, cut the blocks
                                          "### Щоденник" and "### Що несу далі"
                                          into the diary, "### Відмітки" aside;
                                          an indent shared by every line (the
                                          delivery frame of the environment) is
                                          removed first, the answer as received
                                          is kept in raw/answer-<N>.received.md;
                                          a heading "#### Запис після глави N"
                                          written by the reader at the top of
                                          the diary block is not kept, because
                                          task adds its own
  verify  --work DIR [--report FILE]      check that every diary entry stands
                                          byte for byte in its raw answer, in
                                          every later task and in the report

Work folder layout (a working file of the skill, never a book document):
  raw/answer-<N>.md    raw reader answers, saved before anything else
  diary/entry-<N>.md   diary entries, cut verbatim
  diary/carry.md       the latest "what I carry on" list, rewritten by the reader
  marks/marks-<N>.md   per-chapter marks, for the interest curve only
  task-<N>.md          tasks as given to the reader
  cut.log              what clean removed, per chapter

Cleaning removes: YAML frontmatter at the top, Obsidian comments %%...%%,
HTML comments <!-- ... -->, Obsidian callouts ("> [!type] ..." and the quoted
lines that follow). Chapter headings stay. If a book uses callouts as part of
the story (a letter, a document), ask the author before the first call and
run clean with --keep-callouts.

Exit code 2: a block marker is missing in the answer; the script cuts nothing
by guess (book-reading.md, item 4). Standard library only. Files are read as
UTF-8; CRLF becomes LF.
"""
import argparse
import glob
import os
import re
import sys
import textwrap

MARKS = "### Відмітки"
DIARY = "### Щоденник"
CARRY = "### Що несу далі"
BOOK = "### Про книгу"
HEADINGS = (MARKS, DIARY, CARRY, BOOK)


def read(path):
    with open(path, encoding="utf-8-sig") as f:
        return f.read().replace("\r\n", "\n")


def write(path, text):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def clean(text, keep_callouts=False):
    cut = []
    m = re.match(r"\A---\n.*?\n---\n", text, re.S)
    if m:
        cut.append("frontmatter")
        text = text[m.end():]
    for pat, name in ((r"%%.*?%%", "коментар %%"), (r"<!--.*?-->", "коментар <!-- -->")):
        found = re.findall(pat, text, re.S)
        if found:
            cut.append(f"{name} ×{len(found)}")
            text = re.sub(pat, "", text, flags=re.S)
    if not keep_callouts:
        out, inside, n = [], False, 0
        for line in text.split("\n"):
            if re.match(r"\s*>\s*\[!", line):
                inside, n = True, n + 1
                continue
            if inside and re.match(r"\s*>", line):
                continue
            inside = False
            out.append(line)
        if n:
            cut.append(f"callout ×{n}")
        text = "\n".join(out)
    text = re.sub(r"\n{3,}", "\n\n", text).strip() + "\n"
    return text, cut


def frame_text(path):
    if not path:
        return ""
    body = read(path)
    m = re.match(r"\A---\n.*?\n---\n", body, re.S)
    return (body[m.end():] if m else body).strip() + "\n\n---\n\n"


def labels(work):
    names = glob.glob(os.path.join(work, "diary", "entry-*.md"))
    return sorted(os.path.basename(n)[6:-3] for n in names)


def diary_section(work):
    parts = []
    for lab in labels(work):
        entry = read(os.path.join(work, "diary", f"entry-{lab}.md"))
        parts.append(f"#### Запис після глави {lab}\n\n{entry}")
    carry_path = os.path.join(work, "diary", "carry.md")
    out = ""
    if parts:
        out += "### Твій щоденник\n\n" + "\n".join(parts) + "\n"
    if os.path.exists(carry_path):
        out += "### Що ти несеш далі\n\n" + read(carry_path) + "\n"
    return out


def log_cut(work, name, cut):
    line = f"{name}: " + (", ".join(cut) if cut else "нічого") + "\n"
    with open(os.path.join(work, "cut.log"), "a", encoding="utf-8", newline="\n") as f:
        f.write(line)
    sys.stderr.write(line)


def cmd_clean(a):
    for path in a.chapters:
        text, cut = clean(read(path), a.keep_callouts)
        sys.stderr.write(f"{os.path.basename(path)}: " + (", ".join(cut) if cut else "нічого") + "\n")
        sys.stdout.write(text + "\n")


def cmd_task(a):
    os.makedirs(a.work, exist_ok=True)
    head = frame_text(a.frame)
    if a.whole:
        chapters = []
        for path in a.whole:
            text, cut = clean(read(path), a.keep_callouts)
            log_cut(a.work, os.path.basename(path), cut)
            chapters.append(text)
        task = head + "Режим: про книгу\n\n### Книга цілком\n\n" + "\n".join(chapters)
        out = os.path.join(a.work, "task-whole.md")
    else:
        text, cut = clean(read(a.chapter), a.keep_callouts)
        log_cut(a.work, os.path.basename(a.chapter), cut)
        mode = "Режим: про книгу" if a.final else "Режим: запис щоденника"
        task = head + mode + "\n\n" + diary_section(a.work) + "### Текст глави\n\n" + text
        out = os.path.join(a.work, f"task-{a.label}.md")
    write(out, task)
    print(out)


def blocks(answer):
    """Split the answer at the known headings; text before the first one is the preface."""
    pat = re.compile(r"^(" + "|".join(re.escape(h) for h in HEADINGS) + r")[^\n]*$", re.M)
    found = {}
    hits = list(pat.finditer(answer))
    for i, m in enumerate(hits):
        end = hits[i + 1].start() if i + 1 < len(hits) else len(answer)
        found.setdefault(m.group(1), answer[m.end():end].strip("\n").rstrip() + "\n")
    return found


ENTRY_HEAD = re.compile(r"\A\s*#{1,6}\s*Запис після глави[^\n]*\n+")


def cmd_take(a):
    received = read(a.answer)
    answer = textwrap.dedent(received)
    if answer != received:
        write(os.path.join(a.work, "raw", f"answer-{a.label}.received.md"), received)
        log_cut(a.work, f"відповідь {a.label}", ["спільний відступ рядків знято"])
    write(os.path.join(a.work, "raw", f"answer-{a.label}.md"), answer)
    b = blocks(answer)
    need = [MARKS, DIARY] + ([BOOK] if a.final else [CARRY])
    if a.whole:
        need = [MARKS, BOOK]
    missing = [h for h in need if h not in b]
    if missing:
        sys.stderr.write("немає блоків: " + ", ".join(missing) + " — нічого не вирізано\n")
        sys.exit(2)
    write(os.path.join(a.work, "marks", f"marks-{a.label}.md"), b[MARKS])
    if DIARY in b and ENTRY_HEAD.match(b[DIARY]):
        b[DIARY] = ENTRY_HEAD.sub("", b[DIARY], count=1)
        log_cut(a.work, f"відповідь {a.label}", ["заголовок запису від читача"])
    if DIARY in b and not a.whole:
        write(os.path.join(a.work, "diary", f"entry-{a.label}.md"), b[DIARY])
    if CARRY in b and not a.final:
        write(os.path.join(a.work, "diary", "carry.md"), b[CARRY])
    if BOOK in b:
        write(os.path.join(a.work, "book.md"), b[BOOK])
    print("ok: " + ", ".join(h for h in HEADINGS if h in b))


def cmd_verify(a):
    bad = []
    tasks = sorted(glob.glob(os.path.join(a.work, "task-*.md")))
    report = read(a.report) if a.report else None
    for lab in labels(a.work):
        entry = read(os.path.join(a.work, "diary", f"entry-{lab}.md")).strip("\n")
        raw = read(os.path.join(a.work, "raw", f"answer-{lab}.md"))
        if entry not in raw:
            bad.append(f"запис {lab}: не збігається із сирою відповіддю")
        for t in tasks:
            tl = os.path.basename(t)[5:-3]
            if tl == "whole" or tl <= lab:
                continue
            if entry not in read(t):
                bad.append(f"запис {lab}: немає дослівно в {os.path.basename(t)}")
        if report is not None and entry not in report:
            bad.append(f"запис {lab}: немає дослівно у звіті")
    for lab in labels(a.work):
        mk = os.path.join(a.work, "marks", f"marks-{lab}.md")
        if not os.path.exists(mk):
            continue
        marks = read(mk).strip("\n")
        for t in tasks:
            tl = os.path.basename(t)[5:-3]
            if tl != "whole" and tl > lab and marks and marks in read(t):
                bad.append(f"відмітки {lab}: потрапили в {os.path.basename(t)}")
    print("\n".join(bad) if bad else "ok: щоденник збігається байт у байт")
    sys.exit(1 if bad else 0)


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = p.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("clean")
    c.add_argument("chapters", nargs="+")
    c.add_argument("--keep-callouts", action="store_true")
    t = sub.add_parser("task")
    t.add_argument("--work", required=True)
    t.add_argument("--chapter")
    t.add_argument("--label")
    t.add_argument("--whole", nargs="+")
    t.add_argument("--final", action="store_true")
    t.add_argument("--frame")
    t.add_argument("--keep-callouts", action="store_true")
    k = sub.add_parser("take")
    k.add_argument("--work", required=True)
    k.add_argument("--answer", required=True)
    k.add_argument("--label", required=True)
    k.add_argument("--final", action="store_true")
    k.add_argument("--whole", action="store_true")
    v = sub.add_parser("verify")
    v.add_argument("--work", required=True)
    v.add_argument("--report")
    a = p.parse_args()
    if a.cmd == "task" and not a.whole and not (a.chapter and a.label):
        p.error("task: --chapter і --label або --whole")
    {"clean": cmd_clean, "task": cmd_task, "take": cmd_take, "verify": cmd_verify}[a.cmd](a)


if __name__ == "__main__":
    main()
