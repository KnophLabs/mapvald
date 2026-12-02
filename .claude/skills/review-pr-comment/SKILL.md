---
name: review-pr-comment
description: Triage the unresolved comments on the current branch's pull request — from humans and AI reviewers (CodeRabbit, Copilot) alike — into "noise" and "bug", fix every real bug (find → verify → plan → fix → test → update tests), then reply to and resolve every thread and report a per-comment summary in chat. Use when the user says "review the PR comments", "go through the PR feedback", or similar.
metadata:
  author: Marcus Knoph
  organization: Knoph Labs
  created: 2026-07-26
---

# Review PR Comments

Turn _"review the PR comments"_ into a full triage-and-fix pass over the **current
branch's** open pull request. Every unresolved comment — whether it came from a
human reviewer or an AI like CodeRabbit or Copilot — gets read, judged, acted on
(or justifiably not), replied to, and resolved. The deliverable is working fixes
for the real bugs **plus** a clear per-comment account of what happened and why.

**Stay on the current branch.** Do not create or check out a new branch. **Derive
the tracking ticket from the current branch name** — e.g. a branch
`feat/MAP-21-google-analytics` means the ticket is **MAP-21** — and use that
ticket as the commit scope (`fix(MAP-21): …` for real bug fixes). The
`commit-msg` hook enforces `<type>[(scope)][!]: <description>` with an optional
scope; if the branch name carries no `MAP-XXX` key, ask the user which ticket
(or scope, or none) to use.

## 0. Find the PR and load unresolved comments

Find the PR attached to the branch you're on:

```bash
gh pr view --json number,title,url,headRefName
```

If there's no PR for the current branch, stop and tell the user — there's
nothing to review.

Fetch the review threads via GraphQL so you get resolved-state **and** the thread
node id (`PRRT_…`) needed to resolve later. Also pull the top-level issue
comments (the PR conversation) — CodeRabbit posts its walkthrough and summary
there, and Copilot and humans leave feedback in both places:

```bash
OWNER=KnophLabs; REPO=mapvald; PR=<number>

# Inline review threads (with resolved flag + thread node id)
gh api graphql -f query='
  query($owner:String!,$repo:String!,$pr:Int!){
    repository(owner:$owner,name:$repo){
      pullRequest(number:$pr){
        reviewThreads(first:100, after:$cursor){
          pageInfo{ hasNextPage endCursor }
          nodes{
            id isResolved isOutdated
            comments(first:100){
              pageInfo{ hasNextPage }
              nodes{ databaseId author{login} path line body }
            }
          }
        }
      }
    }
  }' -F owner=$OWNER -F repo=$REPO -F pr=$PR -F cursor=null

# Top-level PR conversation comments (CodeRabbit walkthrough, Copilot summaries, human notes)
gh api --paginate repos/$OWNER/$REPO/issues/$PR/comments \
  --jq '.[] | {id, user: .user.login, body}'
```

**Follow the pages.** A busy PR exceeds one page easily — MAP-21's own review
produced 26 threads in a single pass. Re-run the GraphQL query with
`-F cursor=<endCursor>` while `hasNextPage` is true, and keep `--paginate` on
the REST call. If a thread's `comments.pageInfo.hasNextPage` is true, fetch the
rest of that thread too. Reviewing page one and reporting "all comments
handled" is the worst failure this skill has.

**Only work the unresolved ones.** Skip every thread where `isResolved: true` —
a resolved thread is the user's signal "I've handled this, leave it alone."
Don't reply to it, don't re-open it, don't surface it.

### CodeRabbit's own shapes

CodeRabbit is the primary reviewer on this repo (see `.coderabbit.yaml`) and it
posts in ways a plain thread dump can mislead you about:

- Its **walkthrough / summary** top-level comment is a description of the diff,
  not a finding. Don't manufacture work from it.
- **Nitpick comments** arrive collapsed inside a `<details>` block on one thread.
  Expand and judge each one on its merits; several nits under one thread still
  need one verdict each in your summary, and the thread is only resolved once
  they're all addressed.
- Its **committable suggestion** diffs are proposals, not instructions. Apply
  one only if you'd have written the same fix yourself.
- `.coderabbit.yaml` sets `request_changes_workflow: false` deliberately — a bot
  never gates a merge. Treat its verdicts as advice with the same bar as anyone
  else's.

## 1. Categorise every unresolved comment: noise vs. bug

Read each unresolved comment **and the code it points to**, then bucket it:

- **bug** — a real defect or a valid issue: a correctness bug, a security or
  data-integrity hole, a broken/missing test, a genuine violation of the repo's
  conventions
  ([`.github/copilot-instructions.md`](../../../.github/copilot-instructions.md),
  [`.github/instructions/AI_Guidelines.instructions.md`](../../../.github/instructions/AI_Guidelines.instructions.md)).
  These **get fixed**.
- **noise** — the comment doesn't identify a real problem, or asks for a change
  that wouldn't actually improve the code: a false positive, an AI misreading the
  design, a refactor that contradicts how the codebase already works, or pure
  stylistic preference with no substance. These **do not get fixed** — but they
  still get a reply explaining why, and get resolved.

Judge AI and human comments by the **same bar**. CodeRabbit and Copilot are often
right about drift but also misread intent — don't treat their comments as
authoritative, and don't dismiss a human's comment as noise without a concrete
reason. When a comment makes a factual claim, **verify it against the actual
code** before deciding — run the function, read the surrounding logic, and for
anything about stored maps check `src/lib/mapStore.ts` and
`src/types/GeoPdf.types.ts`, the source of truth for what IndexedDB holds. The
`StoredMap` shape is a compatibility contract — users keep maps across deploys —
so a comment that would change it is a bug only if the change still reads maps
saved by the previous version.

Build a **todo list** — one entry per comment — recording the verdict. Use the
todo tooling so progress is visible; work the `bug` items one at a time.

## 2. Fix each bug — one at a time

> **Check the worktree before the first edit.** Run `git status`. If tracked
> files have uncommitted changes, stop and ask — do not edit, and never stash on
> the user's behalf, or a PR fix gets mixed into unrelated work and lands in
> someone else's commit. Untracked files are usually fine; say what you saw.
> Same rule as `execute-jira-task`.

For **each** comment marked `bug`, in order, do the full loop before moving on:

1. **Locate the source.** Open the file/line the comment points at and trace the
   actual cause — don't fix the symptom the comment describes if the root is
   elsewhere.
2. **Verify it's real.** Confirm the bug actually exists (reproduce it, read the
   surrounding logic, check the stored/app state). If verification shows the comment was
   wrong after all, **re-bucket it as noise**: make no change, and carry it
   through §4 (reply + resolve) and §5 (report) like any other noise verdict —
   say so plainly.
3. **Plan the fix.** Decide the minimal correct change and what it touches. Keep
   it scoped to the comment; don't smuggle in unrelated refactors.
4. **Execute it.** Make the change, following the repo coding standards — arrow
   functions, explicit return types, no `any`, enums over string unions,
   `undefined` over `null` in app state (convert a browser/library `null` at the
   call site), block
   comments `/* */` only, stable `id` on containers and inputs, `t()` keys in
   **both** `src/locales/en.json` and `src/locales/nb.json` for user-facing text,
   and dark-mode-safe styling for new UI.
5. **Test that it's actually fixed.** Run the specific test(s)
   (`npm run test:component -- <path>`); reproduce the original scenario and
   confirm it's gone.
6. **Update related tests.** Update or add the **component / e2e** tests that reflect the change so they cover the fixed behaviour. A fix without
   test coverage of the new behaviour isn't done — and every component that gets
   created or edited carries a co-located `*.test.tsx`.

Then move to the next `bug`. Repeat until the todo list is clear.

If several fixes are independent, prefer a **separate commit per comment** (or
per tight cluster) so each resolution maps to a real SHA — `fix(MAP-<n>): …`
using the branch's ticket.
Commit/push only when the user has asked you to; otherwise finish the edits and
verification and leave committing to them. If the resolution reply is going to
reference a commit SHA, that commit must actually exist and be pushed first, or
the reply won't be truthful.

## 3. Definition of Done across the whole change

Before touching GitHub, run the repo's Definition of Done over everything you
changed:

- `npm run lint` and `npm run typecheck` pass — the `pre-commit` hook runs both
  plus a Prettier check on staged files, so a red one blocks the commit anyway.
- The relevant tests pass — `npm run test:component` for unit/component work,
  and `npm run test:e2e` when you touched a flow the e2e suite covers.
- `npm run validate:translations` if you touched `src/locales/*.json`.
- **Prettier** — `npm run prettier`. A large `git status` afterwards is benign
  `autocrlf` line-ending churn on Windows, not a real diff; stage only the paths
  you actually changed.
- `npm run lint:md` if you touched markdown (MD040 — every fence needs a
  language).
- If behaviour changed, update the matching **`wiki/`** page in the same change;
  create `wiki/<Page-Name>.md` and link it from `wiki/_Sidebar.md` (and
  `wiki/Home.md`) if nothing covers it yet. Behaviour changed + wiki stale = not
  done.

## 4. Reply to and resolve every thread

For **every** unresolved comment — both `bug` and `noise` — post a short reply
and then resolve the thread:

- **bug** → reply with what you did to fix it. **Cite a SHA only when a commit
  for it exists and is pushed** — committing needs the user's say-so, so an
  uncommitted working-tree fix is the normal case. Then say exactly that:
  _"Fixed in the working tree (not yet committed) — …"_. Never invent or promise
  a SHA. e.g. _"Fixed in `<sha>` — the cookie delete now enumerates every
  parent domain; added a unit test covering the multi-part-TLD case."_
- **noise** → reply explaining why no change was made and why it's noise. e.g.
  _"No change: the module is intentionally imported for its side-effect-free
  helpers; the flagged 'unused import' is the type-only re-export."_

Reply to an **inline review comment** (write the body to a file to dodge
backtick/quote shell issues):

```bash
gh api repos/$OWNER/$REPO/pulls/$PR/comments/<commentDatabaseId>/replies -F body=@reply.txt
```

Reply to a **top-level PR conversation comment**:

```bash
gh api repos/$OWNER/$REPO/issues/$PR/comments -F body=@reply.txt
```

**Resolve the thread** (needs the thread node id `PRRT_…` from step 0, not the
comment `databaseId`). Resolve **both** fixed and noise threads:

```bash
gh api graphql -f query='
  mutation($threadId:ID!){
    resolveReviewThread(input:{threadId:$threadId}){ thread{ isResolved } }
  }' -F threadId=<PRRT_…>
```

(Top-level conversation comments have no thread to resolve — the reply alone is
the closure for those.)

### Which top-level comments are in scope

The Issue Comments API carries no `isResolved`, so nothing marks one handled and
a later run will re-process the same text — including your own earlier replies.
Before replying to a top-level comment, skip it when:

- it is **CodeRabbit's walkthrough / summary / "review in progress"** — a
  description of the diff, not a finding;
- it was **authored by you** in an earlier pass;
- it **predates a commit that already addressed it**.

What survives is real feedback. Open your reply with a stable marker so the next
run recognises it as handled:

```text
<!-- review-pr-comment: handled -->
```

## 5. Report back in chat

End with a **per-comment summary for the user** — the same information you put on
GitHub, gathered in one place so they can review it. One entry per unresolved
comment:

- **file:line** (or "PR conversation" for top-level) and the reviewer
- **verdict** — `bug` or `noise`
- **what was done** — for bugs: the fix + which tests were updated, plus the
  commit SHA **if one exists**, or "uncommitted" when no commit was asked for;
  for noise: the one-line reason it needed no change

Cover **every** comment you handled, noise included. This chat summary is
expected every time — it's the user's map to spot-check the work.

## Boundaries

- **Stay on the current branch** — never branch or check out; use the **branch's
  own ticket** (derived from its name) in commit references.
- **Skip resolved threads entirely** — don't reply, fix, or surface them.
- **Don't blindly obey CodeRabbit or Copilot** — judge every comment on its
  merits; re-bucket a "bug" to noise (and vice versa) the moment verification
  says so, and say why.
- **Don't commit or push without an explicit instruction** — but a resolution
  reply that cites a SHA requires that commit to already exist and be pushed.
- **Don't invent scope** — fix what the comment identifies; flag anything larger
  rather than smuggling an unrelated refactor into the resolution.
