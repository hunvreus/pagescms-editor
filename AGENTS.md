# Pages CMS editor

- Changes affect both the demo and applications that install the registry component. Preserve HTML and Markdown round trips, selection behavior and the public change callback.
- Edit registry sources and regenerate the published artifact. Verify a strict consumer can install and use the result. See the [README](README.md) for the source layout, builds and deployment.
- Use `npm test` for browser regressions. Run the checks in [CI](.github/workflows/ci.yml) before submitting.
- Merging to `main` can deploy the public editor and registry. Obtain explicit approval first.
