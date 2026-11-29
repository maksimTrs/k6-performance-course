#!/usr/bin/env python3
"""Build every `start/` folder (the recording copy) from its `final/` folder.

Convention (see SPEC.md):
  - A block opens with a line `# ---` (TypeScript: `// ---`), followed by comment lines that
    explain the code below it. The block may be indented (inside a function).
  - start/ keeps every block, keeps the file header (everything before the first block),
    keeps import lines, and replaces the code under each block with one blank line.
  - `# --- keep` (or `// --- keep`) keeps the code under that block too: use it for helpers
    the instructor does not type on camera.
  - A file with no block at all (tests, data, README) is copied unchanged.

    python tools/make_starter.py            # write every start/
    python tools/make_starter.py --check    # exit 1 if any start/ is stale or a block is empty
    python tools/make_starter.py sections/04-script-basics   # one folder
"""

from __future__ import annotations

import argparse
import shutil
import sys
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKIP_DIRS = {"__pycache__", ".pytest_cache", "node_modules", ".ruff_cache", "dist", "build"}


@dataclass(frozen=True)
class Lang:
    comment: str  # "#" or "//"

    @property
    def opener(self) -> str:
        return self.comment + " ---"

    def is_opener(self, line: str) -> bool:
        s = line.strip()
        return s == self.opener or s.startswith(self.opener + " ")

    def is_keep(self, line: str) -> bool:
        return line.strip().split()[2:3] == ["keep"]

    def is_comment(self, line: str) -> bool:
        s = line.strip()
        return s == self.comment or s.startswith(self.comment + " ")


PYTHON = Lang("#")
TYPESCRIPT = Lang("//")
LANGS = {".py": PYTHON, ".ts": TYPESCRIPT, ".tsx": TYPESCRIPT, ".js": TYPESCRIPT, ".mjs": TYPESCRIPT,
         ".java": TYPESCRIPT, ".groovy": TYPESCRIPT, ".go": TYPESCRIPT, ".yaml": PYTHON, ".yml": PYTHON, ".sh": PYTHON,
         ".tf": PYTHON, ".sql": Lang("--"), ".promql": PYTHON}
NAMES = {"Jenkinsfile": TYPESCRIPT, "Dockerfile": PYTHON, "Makefile": PYTHON}


def _import_lines(chunk: list[str], lang: Lang) -> list[str]:
    """Import statements inside a chunk, including multi-line ones."""
    out: list[str] = []
    i = 0
    while i < len(chunk):
        s = chunk[i].strip()
        is_import = (
            (lang is PYTHON and (s.startswith("import ") or (s.startswith("from ") and " import " in s)))
            or (lang is TYPESCRIPT and (s.startswith("import ") or s.startswith("import{")))
        )
        if not is_import:
            i += 1
            continue
        out.append(chunk[i])
        if lang is PYTHON and "(" in s and ")" not in s:
            while i + 1 < len(chunk) and ")" not in chunk[i]:
                i += 1
                out.append(chunk[i])
        elif lang is TYPESCRIPT and " from " not in s and not s.endswith(";") and "'" not in s and '"' not in s:
            while i + 1 < len(chunk) and " from " not in chunk[i] and not chunk[i].rstrip().endswith(";"):
                i += 1
                out.append(chunk[i])
        i += 1
    return out


def strip_source(text: str, lang: Lang) -> str:
    """Return the recording copy of one source file."""
    lines = text.splitlines()
    if not any(lang.is_opener(x) for x in lines):
        return text
    out: list[str] = []
    i = 0
    while i < len(lines) and not lang.is_opener(lines[i]):  # header: docstring, imports
        out.append(lines[i])
        i += 1
    while i < len(lines):
        opener = lines[i]
        keep = lang.is_keep(opener)
        out.append(opener)
        i += 1
        while i < len(lines) and lang.is_comment(lines[i]) and not lang.is_opener(lines[i]):
            out.append(lines[i])
            i += 1
        chunk: list[str] = []
        while i < len(lines) and not lang.is_opener(lines[i]):
            chunk.append(lines[i])
            i += 1
        if keep:
            out.extend(chunk)
            continue
        if not any(x.strip() for x in chunk):
            out.extend(chunk)
            continue
        imports = _import_lines(chunk, lang)
        if all(not x.strip() for x in chunk if x not in imports):
            out.extend(chunk)  # nothing but imports: already a start copy
            continue
        out.extend(imports)
        out.append("")  # where the code goes
        if i < len(lines) and chunk and not chunk[-1].strip():
            out.append("")  # keep a gap before the next block
    while out and not out[-1].strip():
        out.pop()
    return "\n".join(out) + "\n"


def lint_blocks(text: str, lang: Lang) -> list[str]:
    """Problems that would make a bad recording: a block with no explanation."""
    problems = []
    lines = text.splitlines()
    for n, line in enumerate(lines):
        if lang.is_opener(line):
            nxt = lines[n + 1] if n + 1 < len(lines) else ""
            if not (lang.is_comment(nxt) and not lang.is_opener(nxt)):
                problems.append(f"line {n + 1}: block has no comment lines under '{lang.opener}'")
    return problems


def expected_tree(final: Path) -> dict[Path, bytes]:
    """Relative path -> expected bytes of every file in the start/ copy."""
    out: dict[Path, bytes] = {}
    for path in sorted(final.rglob("*")):
        if path.is_dir() or any(part in SKIP_DIRS for part in path.relative_to(final).parts):
            continue
        rel = path.relative_to(final)
        lang = (LANGS.get(path.suffix) or NAMES.get(path.name))
        if lang is None:
            out[rel] = path.read_bytes()
        else:
            out[rel] = strip_source(path.read_text(encoding="utf-8"), lang).encode("utf-8")
    return out


def find_final_dirs(targets: list[str]) -> list[Path]:
    if not targets:
        return sorted(p for p in ROOT.glob("sections/*/final") if p.is_dir()) + sorted(
            p for p in ROOT.glob("capstone/final") if p.is_dir()
        )
    out = []
    for t in targets:
        p = (ROOT / t) if not Path(t).is_absolute() else Path(t)
        out.append(p if p.name == "final" else p / "final")
    return out


def build(final: Path, *, check: bool) -> list[str]:
    start = final.parent / "start"
    problems: list[str] = []
    expected = expected_tree(final)
    for rel in expected:
        src = final / rel
        lang = (LANGS.get(src.suffix) or NAMES.get(src.name))
        if lang is not None:
            problems += [f"{src.relative_to(ROOT)}: {p}" for p in lint_blocks(src.read_text(encoding="utf-8"), lang)]
    existing = {
        p.relative_to(start): p.read_bytes()
        for p in (start.rglob("*") if start.exists() else [])
        if p.is_file() and not any(part in SKIP_DIRS for part in p.relative_to(start).parts)
    }
    stale = sorted(rel for rel in expected if existing.get(rel) != expected[rel])
    extra = sorted(set(existing) - set(expected))
    if check:
        problems += [f"{(start / r).relative_to(ROOT)}: out of date" for r in stale]
        problems += [f"{(start / r).relative_to(ROOT)}: not in final/" for r in extra]
        return problems
    if start.exists():
        for rel in extra:
            (start / rel).unlink()
    for rel in stale:
        dest = start / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(expected[rel])
    # remove now-empty folders
    if start.exists():
        for d in sorted((p for p in start.rglob("*") if p.is_dir()), reverse=True):
            if not any(d.iterdir()):
                shutil.rmtree(d)
    return problems


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("targets", nargs="*", help="module or project folders (default: all)")
    parser.add_argument("--check", action="store_true", help="do not write; fail if anything is stale")
    args = parser.parse_args(argv)
    problems: list[str] = []
    finals = find_final_dirs(args.targets)
    for final in finals:
        if not final.is_dir():
            problems.append(f"{final}: no final/ folder")
            continue
        problems += build(final, check=args.check)
    for p in problems:
        print(p)
    if not args.check:
        print(f"make_starter: wrote {len(finals)} start/ folder(s)")
    elif not problems:
        print(f"make_starter --check: {len(finals)} start/ folder(s) up to date")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
