# Pages CMS editor

- Changes affect both the demo and applications that install the registry component. Preserve HTML and Markdown round trips, selection behavior and the public change callback.
- Edit registry sources and regenerate the published artifact with `npm run registry:build`. See the [README](README.md#registry) for the source layout and consumer contract.

## Testing and publishing

- Add browser regressions in `tests/*.spec.ts`. Reuse nearby Playwright fixtures. For editing changes, check the resulting document and selection in each affected format.
- Run changed tests with `npx playwright test tests/<file>.spec.ts`. Use `npm test` for the browser suite. Run the [CI checks](.github/workflows/ci.yml), including the strict consumer fixture, before submitting.
- Follow the [deployment instructions](README.md#website-deployment). Merging to `main` can deploy the public editor and registry. Obtain explicit approval first.
