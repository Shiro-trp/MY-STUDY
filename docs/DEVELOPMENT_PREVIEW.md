# MY STUDY development preview

- Platform: Cloudflare Workers Builds Preview
- Preview branch: `develop/v0.4.0`
- Preview deploy command: `npx wrangler preview`
- Production branch: `main` (unchanged by preview builds)
- Purpose: build verification only; production data and deployment are kept separate.
- Static asset root: repository root, with development documentation and configuration excluded by `.assetsignore`.

The preview has a separate origin and browser storage from the production app. Do not use preview data as a substitute for the production device's IndexedDB data. No production deployment is performed by this preview workflow.