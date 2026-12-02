---
name: open-ticket
description: Internal Knoph Labs workflow (needs access to the MAP Jira project). Open a MAP Jira ticket, move it to In Progress, branch off development with the ticket key, check it out, then start the described work. Use when the user says "open ticket <description>", "open a ticket for X", or otherwise asks to start a new piece of tracked work.
metadata:
  author: Marcus Knoph
  organization: Knoph Labs
  created: 2026-07-19
---

# Open Ticket

> **Internal Knoph Labs workflow.** This skill drives Knoph Labs' internal Jira
> (the MAP project) and needs access to it through the Atlassian MCP. Outside
> contributors can ignore it — see [`wiki/Contributing.md`](../../../wiki/Contributing.md)
> for how to contribute without Jira.

Turn _"open ticket &lt;description&gt;"_ into the full start-of-work ritual:

1. **Create** a Jira issue in **MAP** describing the problem
2. **Move it to In Progress** (and flag the manual Backlog → board drag — see
   the gap in step 2)
3. **Branch** off `development`, named with the returned key
4. **Check out** the branch
5. **Start working** on the described problem

Everything after the description is the actual task. The ticket and branch are
setup, not the deliverable — don't stop once the branch exists.

## 0. Scope it before creating anything

The description is the request. **Don't ask questions you can answer from the
repo** — investigate first, ask only when a genuine fork would change the work
(e.g. two valid approaches with different blast radius, or a public-facing
naming/wording choice).

Spend a little time in the code **before** writing the ticket. A ticket that
names real files, symbols and line numbers is worth far more than one that
restates the request, and the investigation usually reveals the shape of the fix.

## 1. Create the issue

`mcp__atlassian__createJiraIssue`:

| Field           | Value  |
| --------------- | ------ |
| `projectKey`    | `MAP`  |
| `issueTypeName` | `Task` |

**`cloudId`** — resolve it at runtime with
`mcp__atlassian__getAccessibleAtlassianResources` and pick the site that exposes
the **MAP** project — never paste a literal id. If no accessible site exposes
MAP, stop and tell the user before creating anything.

**Summary** — imperative and specific: _"Gate Google Analytics behind opt-in
cookie consent"_, not _"Analytics"_.

**Description** — markdown. Include, where they apply:

- what the user sees / what's wrong, and **why** it matters
- how the relevant code works today, with real paths and symbols
- the proposed direction, and anything explicitly out of scope
- environment caveats (e.g. Cloudflare Workers bind `process.env` at request
  time, so module-scope reads are `undefined`; `src/lib/geoPdfParser.ts` is
  browser-only and must never be imported at module scope from SSR-reachable
  code)
- anything you discovered while investigating that the next person would
  otherwise have to rediscover

Keep the response short — link the ticket, don't paste the whole body back.

## 2. Move it to In Progress (so it hits the board)

> **Check the branch prerequisites first (§3) — before you transition anything.**
> A dirty worktree, a failed `git fetch` or a failed checkout all stop this skill
> dead. If the transition already happened, Jira now claims work is in progress
> that nobody started. Run the `git status` check and confirm you can branch,
> _then_ transition. If a later step fails anyway, record the status you started
> from and restore it, then tell the user.

New issues land in **To Do**, which sits in the backlog, and the workflow
generally does **not** allow jumping straight to In Progress — expect to walk a
chain such as:

```text
To Do  --("Line up")-->  Up Next  --("Start Work")-->  In Progress
```

**Read the live transitions with `mcp__atlassian__getTransitionsForJiraIssue`
and never hardcode transition ids** — the names above are only an example and
MAP's workflow may differ. Then call
`mcp__atlassian__transitionJiraIssue` for each hop. Each hop is recorded in the
issue history, so expect one entry per hop.

### Known gap: status ≠ board membership

Setting the status to In Progress is **not** enough to get the issue out of the
Backlog and onto the board. In a team-managed project, backlog-vs-board is
separate board state, not an issue field — a ticket sitting in In Progress can
still be in the Backlog, and there's nothing on the issue to set.

Moving it requires the Agile API (`POST /rest/agile/1.0/board/{boardId}/issue`),
and **no available tool exposes it** — the Atlassian MCP has no agile endpoints,
and there's no Jira CLI or API token on this machine.

**So: after transitioning, tell the user to drag the ticket from Backlog to the
board in the Jira UI.** Don't claim it's on the board. If a Jira API token ever
lands in the environment, this step can be scripted and this note removed.

## 3. Branch off development

Always branch from **`origin/development`** — never from whatever is currently
checked out. A previous ticket's branch is a common and easy mistake.

```bash
git fetch origin development --quiet
git checkout -b <type>/MAP-<n>-<kebab-summary> origin/development
```

**Check `git status` first.** Untracked files follow you across branches (fine,
and sometimes deliberate), but uncommitted changes to tracked files can block
the checkout. If the tree is dirty, surface it and let the user decide rather
than stashing on their behalf.

### Branch prefix

The prefix must match the **commit type** used later — `.husky/commit-msg`
enforces `<type>[(scope)][!]: <description>`. The scope is optional in the
hook, but internal Knoph Labs work always uses the ticket key as the scope
(`<type>(MAP-NNN)[!]: …`). Accepted types:

`feat` · `fix` · `chore` · `docs` · `style` · `refactor` · `perf` · `test` ·
`build` · `ci` · `revert`

So `feat/MAP-21-…` → `feat(MAP-21): …`. Use `!` before the colon for a breaking
change.

Pick by the nature of the work, not by convenience: **`fix/` is only for real
bug fixes.** New behaviour is `feat/`, tooling is `chore/`, a speed change is
`perf/`.

## 4. Then do the work

Report the ticket link, the branch name, and get on with it.

Follow the repo's coding standards and Definition of Done as the work lands —
see [`.github/copilot-instructions.md`](../../../.github/copilot-instructions.md)
and
[`.github/instructions/AI_Guidelines.instructions.md`](../../../.github/instructions/AI_Guidelines.instructions.md):
tests created/updated and passing, `npm run lint`, `npm run typecheck`,
`npm run prettier`, `npm run validate:translations` when locales changed,
`npm run lint:md` when markdown changed, and the matching **`wiki/`** page
updated — `wiki/` is the single source of truth for docs and a behaviour change
that leaves it stale is not done.

## Boundaries

- **Don't commit or push.** Opening the ticket and branch is the whole setup
  job; committing stays an explicit instruction from the user.
- **Don't transition beyond In Progress.** Review / Testing / Deploy are the
  user's call once the work is actually reviewed.
- **Don't invent scope.** If the description implies more than was asked, do
  what was asked and flag the rest.
