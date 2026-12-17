---
name: catchup
description: Catch Bryan up on a repo after time away. Audits every plan against the code, then shows a brief in the terminal whose lines open to their proof: what needs his decision, what is ready, what waits, what is stale.
disable-model-invocation: true
---

# Catchup

Bryan's time and decisions are the scarce resource; agent time is cheap. Spend agent time on the full audit so the brief costs him one read.

## 0. Reuse the last brief

Each run saves its brief to `~/.claude/catchup/<repo folder name>.json` as `{ "head": <git rev-parse HEAD>, "tree": <sha1 of git status --porcelain>, "brief": <the show tool's input> }`.

- Same head and same tree: call `mcp__catchup__show` with the saved brief and stop. Seconds, no audit.
- Anything changed: run steps 1 to 4, but audit only the plans and code the change touches (`git diff --name-only <saved head>`, plus the tree's changed files). Every other item carries over from the saved brief as it stands.
- No file: the full run.

## 1. Gather the ground truth

Read these yourself. They are quick and they anchor every auditor.

- Where the repo keeps planned work: its `CLAUDE.md` names it (plan folders, roadmap, task files). Add any root folder holding a `PLAN.md`, `TODO`, or `Status:` line.
- What is live: the deploy record (ledger, tags, release notes), the deploy queue, and the latest migration.
- What is in flight: `git status`, branches with commits main lacks, and `git log --oneline -40`.

Done when you can name every planning source and say what prod runs.

## 2. Audit every plan

Fan out one read-only auditor per family of related plans, 3 to 5 in all, in parallel: orch agents when Bryan names orch, otherwise subagents. Each gets the task in [`AUDIT-TASK.md`](AUDIT-TASK.md) and writes one findings file to the scratchpad.

Done when every planning source from step 1 is in exactly one auditor's task.

## 3. Verify before you believe

Auditors guess. Before a claim reaches the brief, check it yourself against code, git, or the deploy record:

- every DONE or OBSOLETE that would delete or rewrite a doc,
- every decision you put to Bryan (is it truly open, or did a ruling or doc already settle it?),
- every contradiction between two docs.

Done when each claim in the brief has been checked by you.

## 4. Show Bryan the brief

The `catchup` mod draws the brief in the chat: call `mcp__catchup__show` once with it. ctrl+alt+↑ and ctrl+alt+↓ move through it from the prompt and ctrl+alt+Enter opens a line; a click works too. Your reply after the call is one line: the action you take once he answers.

- `now`: prod `<hash>` (`<date>`) · queue `<empty | N staged>` · tree `<clean | what is dirty>`.
- `sections`, in this order, each left out when empty:
  - **Decide**, hint `answer by number`: one item per open question. `line` is the question; `note` is your pick and a few words of why. His decisions unblock everything else, so they come first.
  - **Next**, hint `in the order I'd build`: at most 5, ranked by what unblocks the most; one more item counts the rest, its detail listing them.
  - **Waiting**: `line` is the thing; `note` is `← <who or what>`.
  - **Stale**: one item, `line` is `<N> docs`, `note` says what cleanup does, detail names each doc.
- `line` is a plain name and a few words. Proof (paths, line numbers, commits, quotes) goes in `detail`, one fact per entry.
- Done work gets no item. It shows only in Stale when docs still claim it is pending.
- `next`: the one action you take once he answers.

When the tool is missing (the mod is not loaded), reply with the same brief as markdown, under 20 lines, detail left out.

Then write the save file with the head and tree as they stand now.

Done when the brief is shown, saved, and the reply is one line.
