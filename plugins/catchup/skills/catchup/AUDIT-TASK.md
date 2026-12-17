# Auditor task

Fill in the brackets and hand it over whole. The auditor knows nothing else.

```markdown
## Audit <family name>

Repo: <path>, branch main. Today is <date>. Prod runs <hash> (deployed <date>). Deploy queue: <empty | what>. Latest migration: <file>. Branches main lacks: <none | which>.

Read-only. Your one write is the findings file below. Allowed: reading files, grep, `git log`, `git show`, `git diff`, `git status`. Run nothing else.

Read: <every plan file, roadmap section and ruling file in this family>.

Classify every planned item (each step, PR, roadmap entry, open bullet, unchecked box) as one of:
- DONE: main does it. Proof: file:line or commit.
- OBSOLETE: later code, a later plan or a ruling replaced it. Proof: what replaced it.
- READY: not built, still valid, nothing blocks it.
- BLOCKED: not built, still valid. Name the blocker: Bryan's decision (quote the open question), another item (name it), or a person.
- STALE-DOC: the doc says one thing and main says another. Quote the doc; state what is true.

Check each claim against code and git, never against the plan's own word. A step is DONE only when you found its code. For a step that drops tables or columns, grep for every named column's readers and writers, and look for the migration that drops it.

<family-specific questions, each with its answer shape>

Write findings to <scratchpad>/<family>.md, one section per file:

## <path>
Status line: "<quoted>" or none
True state: <one sentence>
| Item | Class | Proof / blocker |

Report: one line. "done: <file>" or "blocked: <exact error>".
```
