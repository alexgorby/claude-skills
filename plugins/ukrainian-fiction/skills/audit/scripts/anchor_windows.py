"""Narrow reading windows for the "anchor nearby" check (language.md, L14).

Cuts a chapter into sentences and prints, for every sentence, a window:
the last piece of the previous sentence (after its last comma, semicolon
or colon; the whole previous sentence when it has none) plus the current
sentence. The anchor reader (agents/fiction-anchor-reader.md) gets only
these windows, so it cannot fill a far anchor from the rest of the text.

The window is a working rule of the check, not a measured limit. The
script only cuts text; whether a word lacks its anchor is decided by the
reader and then by the executor against the full text (audit.md, A1).

Usage:
  python -X utf8 anchor_windows.py chapter.md > windows.md

Output is Markdown: one block per window, numbered W1, W2, ..., with the
place as "paragraph N, sentence M" counted in the chapter text. Standard
library only.

Text rules (deliberately simple):
  - YAML front matter at the top and lines that start with '#' are skipped;
  - every non-empty line is a paragraph (a dialogue line too);
  - a sentence ends at . ! ? or an ellipsis, optionally followed by a
    closing quote or bracket, when the next text starts after a space;
  - the first sentence of the text gets "(початок тексту)" as its window
    head; windows run across paragraph borders, as the reader does.
Abbreviations with a dot may split a sentence; for a candidate list that
is acceptable.
"""
import re
import sys

END = re.compile(r'(?<=[.!?…])["»”)\]]*\s+')
TAIL = re.compile(r'[,;:]')


def paragraphs(text):
    lines = text.splitlines()
    if lines and lines[0].strip() == '---':
        for i in range(1, len(lines)):
            if lines[i].strip() == '---':
                lines = lines[i + 1:]
                break
    for line in lines:
        s = line.strip()
        if s and not s.startswith('#'):
            yield s


def sentences(par):
    out = []
    for piece in END.split(par):
        piece = piece.strip()
        if piece:
            out.append(piece)
    return out


def tail(sentence):
    parts = TAIL.split(sentence)
    last = parts[-1].strip()
    if len(parts) > 1 and last:
        return '…' + last
    return sentence


def main(argv):
    if len(argv) != 2:
        sys.stderr.write(__doc__)
        return 2
    with open(argv[1], encoding='utf-8') as f:
        text = f.read()
    prev = None
    n = 0
    for p_no, par in enumerate(paragraphs(text), 1):
        for s_no, sent in enumerate(sentences(par), 1):
            n += 1
            head = '(початок тексту)' if prev is None else tail(prev)
            print(f'### W{n} · абз. {p_no}, реч. {s_no}')
            print(f'Попереднє: {head}')
            print(f'Речення: {sent}')
            print()
            prev = sent
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
