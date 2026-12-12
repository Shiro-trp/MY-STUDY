# MY STUDY development preview

- Cloudflare Pages project: `my-study-preview`
- Preview branch: `develop/v0.4.0`
- Production deployments: disabled
- Purpose: verify the v0.4.0 interface and settings without replacing the existing Workers deployment.
- Preview build paths: all repository paths (`*`).

This preview is a separate web origin. Its browser storage is separate from the production app, so it must not be used as a substitute for checking the production device's existing IndexedDB data.
