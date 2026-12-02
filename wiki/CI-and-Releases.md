# CI and Releases

Five workflows under `.github/workflows/`, plus the wiki publisher. None of them
needs a database or any backend service — CI is static analysis, component tests
and Playwright e2e against the dev server.

Only pull requests run CI. The one workflow that runs on a push to `main` is
the wiki publisher.

| Workflow              | Trigger                                                                   | Job                                     |
| --------------------- | ------------------------------------------------------------------------- | --------------------------------------- |
| `ci-pull.yml`         | PRs to `main`, `release/**` or `production` (drafts skipped), or dispatch | The three test tiers behind `CI Gate`   |
| `ci-pull-epic.yml`    | PRs to `epic/**`, drafts skipped                                          | Static checks, then component tests     |
| `ci-pull-labeler.yml` | PR `opened` or `ready_for_review`, drafts skipped                         | Attaches a label from the branch prefix |
| `release-create.yml`  | manual dispatch                                                           | Bump version, open the release PR       |
| `release-publish.yml` | push to `production` touching `package.json`, or manual dispatch          | Tag, GitHub release, back-merge         |
| `publish-wiki.yml`    | push to `main` touching `wiki/**` or the workflow itself                  | Mirror `wiki/` to the GitHub Wiki       |

## Branches

| Branch          | Purpose                                                                  |
| --------------- | ------------------------------------------------------------------------ |
| `main`          | **Default branch.** Every contributor PR targets it.                     |
| `production`    | What Cloudflare deploys. Changed only by release PRs. Tags are cut here. |
| `release/v*`    | Short-lived version bump off `main`, created by `release-create`         |
| `back-merge/v*` | Short-lived, created by `release-publish` to bring the bump to `main`    |
| `epic/*`        | Optional long-running feature lines                                      |

`main` and `production` are protected by a repository ruleset (see
[Branch protection](#branch-protection)).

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
- **Nothing runs on push.** CI belongs to the pull request, where a red result
  can still stop the change. The only push-triggered workflows are the wiki
  publisher (`main`) and the release publisher (`production`).
- **Back-merge PRs run the full pipeline** like any other PR. No branch name
  earns a CI skip — a name is not proof of where the commits came from.
- The e2e tier needs **no secrets and no services**: Playwright starts the dev
  server itself, and the app is local-only. It uploads the Playwright HTML report
  as an artifact (kept 7 days) and prints a summary of failed specs.
- The test tiers run on **`ubuntu-24.04`**, pinned rather than
  `ubuntu-latest`: `latest` became Ubuntu 26.04, which Playwright 1.60 has no
  Chromium build for. Move to a newer image once Playwright supports it.
- Node **24** everywhere, with `node_modules` cached on the lockfile hash and
  Playwright browsers cached on the Playwright version.

See [[Testing]] for what each tier actually asserts.

## Labels

`ci-pull-labeler.yml` maps the branch prefix to a PR label per
`.github/pr-labeler.yml`:

```text
feat/*      → feat        epic/*        → epic
fix/*       → bug         release/*     → release
chore/*     → chore       back-merge/*  → back-merge
docs/*      → docs
refactor/*  → refactor
test/*      → test
```

**These labels must already exist in the repo** or the action cannot attach
them. On a fork, create them under **Issues → Labels** if you want labelling.

## Cutting a release

1. **Actions → Create Release → Run workflow**, choosing the bump
   (`patch` / `minor` / `major`).
2. The workflow branches `release/vX.Y.Z` off `main` with the bumped
   `package.json`, and opens a PR into `production`.
3. Review, approve and merge that PR with a **merge commit**. Cloudflare
   deploys `production`.
4. The push to `production` runs `release-publish.yml`, which:
   - reads the version from `package.json` (or a dispatch override),
   - skips the tag and release if that tag already exists,
   - creates the tag and the GitHub release on `production`,
   - opens a **back-merge PR** (`back-merge/vX.Y.Z` → `main`). If that
     branch already exists the job **fails** rather than reusing a branch it did
     not create: check the branch, delete it, and re-run.
5. Once CI passes, merge the back-merge PR (never auto-merged) so `main` carries
   the version bump. It is opened with your token, so you merge it using the
   admin bypass (see below).

## Branch protection

One repository ruleset, **Protect main and production**, covers both branches:

- **Pull request required** — no direct pushes, for anyone.
- **One approval from a code owner** (`.github/CODEOWNERS`), dismissed when new
  commits are pushed.
- **`CI Gate` must pass.**
- **No force-push and no deletion.**

The maintainer (repository admin) can bypass the review requirement **only
inside a pull request**, so they can merge their own PRs — they still cannot
push directly. Outside contributors have no write access: they fork and open a
PR, and nothing merges without the maintainer's approval.

### Secrets

- **`RELEASE_TOKEN`** — required by both release workflows; a PR opened
  with it (unlike one opened with `GITHUB_TOKEN`) triggers CI. The default
  `GITHUB_TOKEN` cannot push past branch protection.

The PR pipeline and the wiki publisher use only the built-in `GITHUB_TOKEN`.

## Deployment

Mapvald deploys as a **Cloudflare Worker** (`wrangler.jsonc`, worker name
`mapvald`) with **`production`** as the production branch. Cloudflare builds on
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
