# CI and Releases

Five workflows under `.github/workflows/`, plus the wiki publisher. None of them
needs a database or any backend service — CI is static analysis, component tests
and Playwright e2e against the dev server.

| Workflow              | Trigger                                                                      | Job                                     |
| --------------------- | ---------------------------------------------------------------------------- | --------------------------------------- |
| `ci-pull.yml`         | PRs to `main` (drafts skipped), pushes to `main`, or manual dispatch         | The three test tiers behind `CI Gate`   |
| `ci-pull-epic.yml`    | PRs to `epic/**`, drafts skipped                                             | Static checks, then component tests     |
| `ci-pull-labeler.yml` | PR `opened` or `ready_for_review`, drafts skipped                            | Attaches a label from the branch prefix |
| `release-create.yml`  | manual dispatch                                                              | Bump version, open the release PR       |
| `release-publish.yml` | push to `main` touching `package.json`, or manual dispatch                   | Tag, GitHub release, optional Jira      |
| `publish-wiki.yml`    | push to `main` touching `wiki/**` or the workflow itself, or manual dispatch | Mirror `wiki/` to the GitHub Wiki       |

## Branches

`main` is the **only long-lived branch**. It is the default branch, every PR
targets it, it is what Cloudflare deploys, and release tags are cut on it.

| Branch       | Purpose                                                  |
| ------------ | -------------------------------------------------------- |
| `main`       | **Default branch.** PRs target this; deployed on merge.  |
| `release/v*` | Short-lived version-bump PR, created by `release-create` |
| `epic/*`     | Optional long-running feature lines                      |

Feature branches are named `<type>/<short-summary>` (Knoph Labs uses
`<type>/MAP-<n>-<kebab-summary>`), matching the commit type the `commit-msg`
hook will require. See [[Contributing]].

## The PR pipeline

`ci-pull.yml` runs three tiers, with `CI Gate` as the **single required check**:

| Tier | Job                                            | Runs on          |
| ---- | ---------------------------------------------- | ---------------- |
| 1    | Translation validation, lint, typecheck, build | ready-for-review |
| 2    | Vitest component                               | ready-for-review |
| 3    | Playwright E2E (Chromium)                      | ready-for-review |

- **Draft PRs run nothing.** No tier, no labeler, no runner minutes. Marking the
  PR **Ready for review** is what starts CI — that is why `ready_for_review` is
  in the workflow's `types`, and without it a PR opened as a draft would never
  get the required `CI Gate` check and could not be merged.
- **You still get review feedback while drafting.** CodeRabbit reviews drafts on
  purpose (`.coderabbit.yaml` sets `drafts: true`); it is a separate service, not
  a GitHub Action, so this change does not touch it.
- **CodeRabbit reviews PRs whose base is `main`.** `auto_review.base_branches`
  lists that one branch. The list **extends** the repository default branch
  rather than replacing it, and `main` _is_ the default, so the entry documents
  the default rather than narrowing it.
- `CI Gate` reports green on a draft and says explicitly that nothing ran. A
  draft cannot be merged anyway, and flipping it to ready fires a fresh, real
  run.
- **Pushes to `main` run the full pipeline too**, so the default branch always
  shows a current result.
- The e2e tier needs **no secrets and no services**: Playwright starts the dev
  server itself, and the app is local-only. It uploads the Playwright HTML report
  as an artifact (kept 7 days) and prints a summary of failed specs.
- Node **24** everywhere, with `node_modules` cached on the lockfile hash and
  Playwright browsers cached on the Playwright version.

See [[Testing]] for what each tier actually asserts.

## Labels

`ci-pull-labeler.yml` maps the branch prefix to a PR label per
`.github/pr-labeler.yml`:

```text
feat/*      → feat        epic/*        → epic
fix/*       → bug         release/*     → release
chore/*     → chore
docs/*      → docs
refactor/*  → refactor
test/*      → test
```

**These labels must already exist in the repo** or the action cannot attach
them. On a fork, create them under **Issues → Labels** if you want labelling.

## Cutting a release

1. **Actions → Create Release → Run workflow**, choosing the bump
   (`patch` / `minor` / `major`).
2. The workflow bumps `package.json`, pushes a `release/vX.Y.Z` branch, and
   opens a PR into `main`.
3. Review and merge that PR.
4. The push to `main` triggers `release-publish.yml`, which:
   - determines the version from `package.json` (or a dispatch override),
   - skips everything if the tag already exists — so an ordinary dependency
     bump that touches `package.json` does not publish anything,
   - creates the tag and the GitHub release on `main`,
   - **only if the `JIRA_API_TOKEN` secret is set**, creates the `vX.Y.Z` fix
     version in Jira and transitions every issue in the **Deploy** column to
     **Done**.

### Secrets

- **`RELEASE_TOKEN`** — required by both release workflows. The default
  `GITHUB_TOKEN` cannot push past branch protection.
- **`JIRA_API_TOKEN`, `JIRA_BASE_URL`, `JIRA_USER_EMAIL`, `JIRA_PROJECT_KEY`** —
  optional, for Knoph Labs' Jira step. Without `JIRA_API_TOKEN` the step is
  skipped and the release still completes cleanly.

The PR pipeline and the wiki publisher use only the built-in `GITHUB_TOKEN`.

## Deployment

Mapvald deploys as a **Cloudflare Worker** (`wrangler.jsonc`, worker name
`mapvald`) with `main` as the production branch. Cloudflare builds on
push. Locally, or to deploy your own copy:

```bash
npm run preview   # build, then serve through wrangler dev
npm run deploy    # build, then wrangler deploy
```

No secrets or Worker bindings are required. The optional `VITE_*` variables
(see [[Developer Setup]]) are baked in at build time, so set them in the build
environment rather than as Worker runtime variables.

## See also

- [[Testing]] · [[Contributing]] · [[Wiki Publishing]]
