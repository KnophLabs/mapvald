# Contributing

Mapvald is open source under the **MIT license** and contributions are welcome —
bug fixes, features, translations and documentation alike. The repository is
[KnophLabs/mapvald](https://github.com/KnophLabs/mapvald).

## Workflow

1. **Fork** the repository and clone your fork. Set up with [[Developer Setup]]
   — it is just Node 24 and `npm ci`.
2. **Branch** off `development` (the default branch), named for the kind of
   change:

   ```text
   feat/gpx-waypoints
   fix/ios-gps-marker
   docs/testing-page
   ```

3. Make the change, meeting the [Definition of Done](#definition-of-done) below.
4. **Open a pull request** into `development`. Open it as a draft while you
   iterate if you like — CI runs once you mark it **Ready for review**. See
   [[CI and Releases]].

## Commit messages

`.husky/commit-msg` enforces Conventional-Commits style:

```text
<type>[(scope)][!]: <description>
```

- **Types:** `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `perf`,
  `test`, `build`, `ci`, `revert`.
- **Scope** is optional and free-form. Knoph Labs puts its Jira key there for
  internal work (`feat(MAP-27): …`); you can use any short scope, or none.
- **`!`** before the colon marks a breaking change.
- Merge and Revert commits are exempt.

```text
feat: add GPX waypoint import
fix(gps): keep the position marker on iOS
docs(wiki): describe the e2e fixtures
refactor(storage)!: drop the legacy single-blob layout
```

`fix` is only for real bug fixes — new behaviour is `feat`, tooling is `chore`.

## Definition of Done

A change is ready for review when all of this is true:

1. **Tests** created or updated, and passing — `npm run test:component`, plus
   `npm run test:e2e` for anything user-visible. Every component you create or
   edit carries a co-located test. See [[Testing]].
2. `npm run lint` and `npm run typecheck` pass.
3. `npm run prettier` has been run. On Windows a large `git status` afterwards is
   benign `autocrlf` line-ending churn, not a real diff.
4. `npm run validate:translations` passes if you touched `src/locales/` — every
   key must exist in **both** `en.json` and `nb.json`.
5. `npm run lint:md` passes if you changed markdown (every code fence needs a
   language).
6. **The matching `wiki/` page is updated in the same change.** Behaviour
   changed and wiki stale means not done. See [[Wiki Publishing]].

The pre-commit hook runs most of these for you. The code conventions themselves
are in [[Coding Standards]].

## Ground rules

- **Keep it local-only.** Mapvald has no backend and no accounts, and users'
  maps never leave their device. A change that sends map data or location
  anywhere is an architecture change — open an issue to discuss it first. See
  [[Architecture]].
- **Bigger changes start as an issue**, so the approach can be agreed before
  you invest in it.

## License

Mapvald is released under the [MIT License](https://github.com/KnophLabs/mapvald/blob/development/LICENSE).
By contributing, you agree that your contributions are licensed under the same
terms.

## See also

- [[Developer Setup]] · [[Coding Standards]] · [[Testing]] · [[CI and Releases]]
