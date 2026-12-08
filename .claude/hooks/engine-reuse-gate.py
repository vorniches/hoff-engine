#!/usr/bin/env python3
"""PreToolUse gate: nothing new goes into the engine's story layer before the engine has been searched.

Blocks (exit 2, the reason goes back to the agent) when a tool call would add:
- a new file under engine/src/story/ or engine/assets/sounds/ (Write);
- a new builder (`export function create…`), a new location or prop kind in build.js, or a new sound
  entry in assets/sounds/index.js (Edit or Write);
- any shell command that writes into those folders (redirects, sed -i, tee, cp, mv, curl -o, python
  writes).

A call passes when engine/.reuse-check.md exists and names every new thing it adds, together with what
the engine search found and why it does not fit. When it blocks, the gate itself searches engine/src and
engine/docs for the words in the new names and prints what is already there.
"""
import json
import os
import re
import subprocess
import sys
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ENGINE = os.path.join(ROOT, 'engine')
CHECK = os.path.join(ENGINE, '.reuse-check.md')
GUARDED = (os.path.join(ENGINE, 'src', 'story') + os.sep, os.path.join(ENGINE, 'assets', 'sounds') + os.sep)
STOP = {'create', 'make', 'build', 'the', 'and', 'with', 'props', 'prop', 'story', 'js', 'png', 'wav', 'mp3', 'new', 'location', 'locations', 'export', 'function'}


def words(names):
    out = []
    for name in names:
        name = re.sub(r'\.(js|png|wav|mp3|md)$', '', os.path.basename(name))
        for part in re.split(r'[^A-Za-z0-9]+|(?<=[a-z])(?=[A-Z])', name):
            part = part.lower()
            if len(part) > 2 and part not in STOP and part not in out:
                out.append(part)
    return out


def search(terms):
    lines = []
    for term in terms[:6]:
        try:
            res = subprocess.run(['grep', '-rnil', '--include=*.js', '--include=*.md', '--include=*.json', term,
                                  os.path.join(ENGINE, 'src'), os.path.join(ENGINE, 'docs'), os.path.join(ENGINE, 'assets', 'sounds', 'index.js')],
                                 capture_output=True, text=True, timeout=8)
            hits = [os.path.relpath(p, ROOT) for p in res.stdout.split() if '/textures/' not in p][:8]
        except Exception:
            hits = []
        lines.append(f'  "{term}": ' + (', '.join(hits) if hits else 'nothing found'))
    return '\n'.join(lines)


def checked(names):
    if not os.path.exists(CHECK):
        return [n for n in names]
    text = open(CHECK, encoding='utf-8').read().lower()
    return [n for n in names if os.path.splitext(os.path.basename(n))[0].lower() not in text]


def block(names, what):
    missing = checked(names)
    if not missing:
        return
    terms = words(missing)
    msg = (f'ENGINE REUSE GATE: {what}: {", ".join(missing)}.\n'
           f'Before adding anything new to the engine, search the whole engine (engine/src, engine/docs, '
           f'engine/AGENTS.md, docs/agent-guide.md, docs/construction-library.md, docs/master-plan.md), not only '
           f'the story catalog, and record it in engine/.reuse-check.md: for each new name, what exists and why it '
           f'does not fit.\nAlready in the engine for these words:\n{search(terms)}\n')
    print(msg, file=sys.stderr)
    sys.exit(2)


def guarded(path):
    path = os.path.abspath(path)
    return path.startswith(GUARDED)


def new_names_in(text):
    names = re.findall(r'export\s+function\s+(create[A-Za-z0-9]+)', text)
    names += re.findall(r"^\s*'([a-z0-9-]+)'\s*:\s*\{\s*(?:ref:[^,]+,\s*)?url\s*:", text, re.M)
    return names


def main():
    data = json.load(sys.stdin)
    tool, inp = data.get('tool_name'), data.get('tool_input') or {}
    if tool == 'Write':
        path = inp.get('file_path', '')
        if not guarded(path):
            return
        if not os.path.exists(path):
            block([path], 'new file in the engine')
        old = open(path, encoding='utf-8', errors='ignore').read()
        added = [n for n in new_names_in(inp.get('content', '')) if n not in old]
        if added:
            block(added, 'new builders or sounds')
    elif tool == 'Edit':
        path = inp.get('file_path', '')
        if not guarded(path):
            return
        old = inp.get('old_string', '')
        added = [n for n in new_names_in(inp.get('new_string', '')) if n not in old]
        if path.endswith(os.path.join('story', 'build.js')):
            keys_new = set(re.findall(r"([A-Za-z0-9-]+)'?\s*:\s*create[A-Za-z0-9]+", inp.get('new_string', '')))
            keys_old = set(re.findall(r"([A-Za-z0-9-]+)'?\s*:\s*create[A-Za-z0-9]+", old))
            added += sorted(keys_new - keys_old)
        if added:
            block(added, 'new builders, kinds or sounds')
    elif tool == 'Bash':
        cmd = inp.get('command', '')
        if not re.search(r'engine/(src/story|assets/sounds)|src/story|assets/sounds', cmd):
            return
        bare = re.sub(r'\d?>\s*/dev/null|\d?>&\d', '', cmd)
        if not re.search(r"(>\s*[^&\s]|sed\s+-i|\btee\b|\bcp\b|\bmv\b|curl\b[^|]*\s-o\s|open\([^)]*['\"]w|write_text|writeFile|\.save\()", bare):
            return
        fresh = os.path.exists(CHECK) and time.time() - os.path.getmtime(CHECK) < 3 * 3600
        if not fresh:
            print('ENGINE REUSE GATE: this shell command writes into engine/src/story or engine/assets/sounds. '
                  'Record what you searched in the engine and why it does not fit in engine/.reuse-check.md '
                  '(updated within the last 3 hours) first, or make the change with Write/Edit so the gate can '
                  'check the new names.', file=sys.stderr)
            sys.exit(2)


if __name__ == '__main__':
    main()
