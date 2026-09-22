# Tiltwell — Build Review

This file exists only to create a reviewable PR. All code is already deployed on `main`.

**Merge this PR to acknowledge the build.** Closing without merging is also fine.

## Links

- **GitHub Pages:** https://ben-gy.github.io/tiltwell/ *(redirects to custom domain once DNS is set)*
- **Custom domain:** https://tiltwell.benrichardson.dev *(live after DNS + cert below)*

## DNS setup required

Add in Cloudflare (`benrichardson.dev` zone):

| Type | Name | Target | Proxy |
|------|------|--------|-------|
| CNAME | `tiltwell` | `ben-gy.github.io` | DNS only (grey cloud) |

Then trigger cert issuance:
```bash
gh api repos/ben-gy/tiltwell/pages -X PUT -f cname=""
sleep 3
gh api repos/ben-gy/tiltwell/pages -X PUT -f cname="tiltwell.benrichardson.dev"
```

*(DNS + CNAME were already created by the build pipeline; the TLS cert was still
issuing at hand-off — GitHub/Let's Encrypt completes it asynchronously.)*
