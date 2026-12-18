# Changelog

## v1.0.0 — 2026-12-18

First public release.

### Included

- Node.js 20+ CLI with zero runtime dependencies and no build step.
- Commands: `audit`, `upgrade`, `license activate`, `license status`, `license deactivate`, `version`, `help`.
- Polar customer-portal license client: activate, validate, deactivate.
- `LicenseManager`: per-device activation, 24-hour validation cache by default, seven-day bounded offline grace, tampered-cache cap, revocation/expiry handling, config-mismatch protection, local and remote deactivation.
- Demo launch audit: ten checks for CLI packages, two visible in the free preview, all ten and fixes with Pro.
- Human-readable and `--json` output; consistent non-zero exit codes; global `--no-color` and `NO_COLOR` support.
- Responsive storefront template with pricing, FAQ, terms, privacy, and commercial license pages; self-hosted fonts.
- 37 tests using Node's built-in test runner and a local stateful Polar mock.
- Reproducible ZIP builder (`npm run pack:kit`) with SHA-256 manifest.
- CI matrix for Node 20/22/24 on Linux plus Windows and macOS; tag-triggered GitHub Release workflow.
- Guides: quickstart, Polar setup, customization, security and licensing model, launch playbook, terms/privacy/refund templates.
- Commercial license for unlimited own and client products; no resale of the kit source as a template.

### Release artifact

- File: `paidcli-kit-1.0.0.zip`
- Size: 426,561 bytes (51 files including `MANIFEST.txt`)
- SHA-256: `b03ad0e92952935571205bd73eeadb535e99a986fb59771254e52a5c74249eaf`

The same inputs rebuild to the same archive hash.
