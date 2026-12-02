# Wiki Publishing

This wiki **is** the project documentation — there is no separate `docs/`
folder. It is **generated**, not hand-edited in the GitHub Wiki UI: the source
lives in the
[`wiki/`](https://github.com/KnophLabs/mapvald/tree/development/wiki) folder of
the main repository and is published automatically.

## Keep the wiki updated (standing rule)

**When you add or change a feature, update the relevant wiki page(s) in the same
change.** This is part of the [[Coding Standards]] Definition of Done — behaviour
changed and wiki stale means the change is not done.

Good documentation means:

- Clear explanation of what the feature does and how to use it.
- **Code examples** where they help a developer.
- **Screenshots / images** for user-facing features — put them in
  `wiki/images/` and reference as `images/<file>.png`.
- Any **new page** added to `wiki/_Sidebar.md` and, if relevant, `wiki/Home.md`.

Pages are split into a **User Guide** and a **Developer Guide** — put content
under the audience it serves.

Treat existing pages as a **starting point, not ground truth**. They are meant
to be current but can lag the code. Verify names, paths and behaviour against
the source before relying on them, and fix the page as part of your change when
you find it stale.

## How it works

1. You edit markdown in `wiki/` on a branch and open a PR.
2. When the change merges to **`development`**, the **Publish Wiki** action
   (`.github/workflows/publish-wiki.yml`) runs.
3. The action clones `mapvald.wiki.git` and `rsync`s the `wiki/` folder over it
   (`--delete`, excluding `.git`), then commits and pushes.

Because it **mirrors**, the `wiki/` folder is the single source of truth — pages
edited directly in the GitHub Wiki UI are overwritten on the next sync. The step
is plain `git` and `rsync` in the workflow, not a third-party action, so it is
fully auditable. The token is fed to git via `GIT_ASKPASS`, so it never lands in
a remote URL, `.git/config`, or error output.

## Editing a page

- **Filename maps to page title**: hyphens become spaces. `Map-Storage.md`
  becomes the page **"Map Storage"**.
- **Links between pages**: use the double-bracket form, e.g. `[[Getting Started]]`.
- **Navigation**: `_Sidebar.md` (left nav) and `_Footer.md` (footer) are special
  files. **Landing page**: `Home.md`.
- **Every code fence needs a language.** A bare fence renders without syntax
  highlighting on the published wiki. Use `text` for directory trees, console
  output and ASCII diagrams — it is the right answer more often than not.

### Markdown linting

Prettier formats markdown but never adds a fence language, so unlabelled blocks
used to sail through every check. `markdownlint-cli2` now enforces **MD040** —
and only MD040:

```bash
npm run lint:md          # the whole repo
```

It also runs in `lint-staged`, so a bare fence fails the commit.

`.markdownlint-cli2.jsonc` sets `default: false` deliberately: the full ruleset
reports a large MD013 (line-length) backlog and would fight Prettier over
wrapping. Enabling one rule keeps the output to the thing we actually want.
Adding more rules is fine — measure first, and fix the backlog in the same
change rather than leaving a hook that fails on files nobody touched.

To find unlabelled fences, ask the linter rather than grepping for a fence. A
naive script that toggles on every fence line reports the _closing_ fence of a
correctly-labelled block as a violation:

```bash
npx markdownlint-cli2 "**/*.md" 2>&1 | grep MD040
```

## Adding a new page

1. Create `wiki/My-New-Page.md`.
2. Add a link in `wiki/_Sidebar.md` and, if relevant, `wiki/Home.md`.
3. Open a PR; merge to `development`; the page appears after the action runs.

## One-time GitHub setup (maintainer runbook)

GitHub does not create the wiki's git backend until a wiki exists with at least
one page. For **this** repository all three steps are **already done** — the
backend exists and Actions has write permission — so the list below is only for
reference, or for standing a new repo up:

1. **Enable the wiki** — Settings → General → Features → check **Wikis**
   (or `gh api repos/KnophLabs/mapvald --method PATCH -f has_wiki=true`).
2. **Create the first page** — the **Wiki** tab → _Create the first page_ → save
   anything. This bootstraps `.wiki.git` and **must** be done in the web UI (the
   API cannot create wiki pages). The workflow overwrites it on the first sync.
3. **Allow Actions to write** — Settings → Actions → General → Workflow
   permissions → **Read and write permissions**. The workflow also declares
   `permissions: contents: write`.
4. **Trigger the first publish** — merge a `wiki/**` change to `development`, or
   **Actions → Publish Wiki → Run workflow**.

## Verifying and troubleshooting

After the workflow succeeds, open the repo's **Wiki** tab — `Home`, the sidebar
and the pages should match `wiki/`. The workflow log shows the commit it pushed,
or "No wiki changes to publish."

| Symptom                           | Likely cause / fix                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------------- |
| Workflow fails cloning the wiki   | Wiki not enabled, or first page never created (steps 1–2)                              |
| `403` / permission denied on push | Workflow permissions not set to read/write (step 3)                                    |
| Changes do not appear             | Push did not touch `wiki/**`, or was not on `development`. Use **Run workflow**        |
| Wiki emptied / pages missing      | Source path did not resolve to `wiki/` — the explicit `rsync wiki/ …` step avoids this |
| A UI edit disappeared             | Expected — the sync mirrors `wiki/`. Make the change in `wiki/` instead                |

## See also

- [[Contributing]] · [[Coding Standards]] · [[CI and Releases]]
