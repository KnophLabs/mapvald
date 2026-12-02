# Contributing to Mapvald

Thanks for helping. The full guide lives in the wiki:
[Contributing](./wiki/Contributing.md). The short version:

1. Fork the repo and create a branch, e.g. `feat/scale-bar`.
2. Use Node 24 (`nvm use`), then `npm ci` and `npm run dev`.
3. Follow the [Coding Standards](./wiki/Coding-Standards.md) and add or update a
   test for every component you create or change.
4. Before opening a pull request, run:

   ```bash
   npm run lint
   npm run typecheck
   npm run test:component
   npm run prettier
   ```

   Run `npm run validate:translations` if you changed `src/locales/`, and
   `npm run lint:md` if you changed markdown.

5. Commit messages follow `<type>[(scope)][!]: <description>`, for example
   `feat: add a scale bar` or `fix(gps): keep the marker on iOS`.
6. If your change alters behaviour, update the matching page in `wiki/`.

By contributing you agree that your contribution is licensed under the
[MIT License](./LICENSE).
