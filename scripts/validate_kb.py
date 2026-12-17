#!/usr/bin/env python3
"""Validate the triage knowledge base in src/kb.ts.

- Parses the KB array (a JS object literal) out of the TypeScript source.
- Reports duplicate keywords, both within a single category and across
  categories (case-insensitive).
- Exports the parsed knowledge base to kb.json.

Usage:
    python3 scripts/validate_kb.py [--strict]

    --strict   exit 1 when duplicates are found (default: report only)
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KB_TS = ROOT / "src" / "kb.ts"
KB_JSON = ROOT / "kb.json"


def parse_js_literal(text: str, start: int):
    """Parse a JS object/array literal starting at `start` (at '{' or '[')."""
    pairs = {"{": "}", "[": "]"}
    close = pairs[text[start]]
    depth = 0
    i = start
    in_str = None
    n = len(text)
    while i < n:
        c = text[i]
        if in_str:
            if c == "\\":
                i += 2
                continue
            if c == in_str:
                in_str = None
        elif c in "'\"":
            in_str = c
        elif c in "{[":
            depth += 1
        elif c in "}]":
            depth -= 1
            if depth == 0 and c == close:
                return text[start : i + 1]
        i += 1
    raise ValueError("unbalanced literal")


def js_to_json(literal: str) -> str:
    """Convert a JSON-compatible JS literal (unquoted keys, ' strings) to JSON."""
    out = []
    last_sig = ""
    i = 0
    n = len(literal)
    in_str = None
    while i < n:
        c = literal[i]
        if in_str:
            if c == "\\":
                out.append(c)
                out.append(literal[i + 1])
                i += 2
                continue
            if c == in_str:
                in_str = None
                out.append('"' if in_str is None else c)
                last_sig = c
                i += 1
                continue
            if c == '"':
                out.append('\\"')
                i += 1
                continue
            out.append(c)
            i += 1
            continue
        if c in "'\"":
            in_str = c
            out.append('"' if c == "'" else c)
            i += 1
            continue
        if c == "/" and literal[i + 1] == "/":
            while i < n and literal[i] != "\n":
                i += 1
            continue
        if c == "/" and literal[i + 1] == "*":
            i = literal.find("*/", i) + 2
            continue
        if c not in " \t\r\n":
            # unquoted object key: identifier after '{' '[' or ','
            m = re.match(r"([A-Za-z_$][\w$]*)\s*:", literal[i:])
            if m and last_sig in "{[," and m.group(1) not in ("true", "false", "null"):
                out.append('"' + m.group(1) + '":')
                i += m.end()
                last_sig = ":"
                continue
            last_sig = c
        out.append(c)
        i += 1
    return "".join(out)


def load_kb() -> list:
    src = KB_TS.read_text(encoding="utf-8")
    m = re.search(r"^var KB(?::\s*[\w<>\[\]]+)?\s*=\s*", src, re.M)
    if not m:
        raise SystemExit(f"KB declaration not found in {KB_TS}")
    literal = parse_js_literal(src, m.end())
    return json.loads(js_to_json(literal))


def main() -> int:
    strict = "--strict" in sys.argv
    kb = load_kb()

    KB_JSON.write_text(json.dumps(kb, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    seen: dict = {}
    dupes = []
    for entry in kb:
        for kw in entry.get("match", []):
            k = kw.strip().lower()
            if k in seen:
                dupes.append((k, seen[k], entry.get("id", "?")))
            else:
                seen[k] = entry.get("id", "?")

    print(f"KB entries: {len(kb)}")
    print(f"Unique keywords: {len(seen)}")
    if dupes:
        print(f"\nDuplicate keywords ({len(dupes)}):")
        for kw, first, second in dupes:
            flag = " (same category)" if first == second else ""
            print(f"  '{kw}'  first in '{first}'  again in '{second}'{flag}")
    else:
        print("No duplicate keywords.")

    print(f"\nExported {KB_JSON.relative_to(ROOT)}")
    return 1 if strict and dupes else 0


if __name__ == "__main__":
    sys.exit(main())
