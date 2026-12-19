# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.2.x (current: 1.2.0) | Yes |

## Reporting a vulnerability

Please do not include exploit details, license keys, Creem API keys, customer information, or other sensitive data in a public GitHub issue.

Open a minimal issue at <https://github.com/dongming498/paidcli/issues> saying that you would like to report a security issue, and we will arrange a private channel for the details. Include the affected file or command, the version, and the impact once a private channel is available.

## Scope

In scope:

- The PaidCLI CLI source and tests shipped in the kit.
- License cache handling, activation/validation logic, and local file behavior.
- The storefront template's client-side code and any secrets accidentally exposed in the public repository or release archive.

Out of scope:

- Creem's platform, API, checkout, and dashboard (report those to Creem).
- Vulnerabilities that require modifying the user's own machine or patching the client-side JavaScript.
- The documented limitation that a determined user can bypass client-side license checks. See [docs/security.md](./docs/security.md).

## Design notes

- The CLI never contains or reads a Creem API key. It calls only the public `/v1/client/licenses/*` endpoints with the license key alone.
- Only public identifiers (store ID, product ID, checkout URL) are embedded in the client. Returned `product_id` and `store_id` values must match them before Pro is granted.
- Validation requires HTTP 200 with key status `active`, instance status `active`, and the matching instance ID; disabled, expired, inactive, and deactivated states are denied even though Creem returns HTTP 200.
- A 404, or a disconnected network, timeouts, HTTP 429, or 5xx only allow access through offline grace for a bounded window capped at the last successful verification plus `offlineGraceDays`.
- Every activation creates a Creem instance; the CLI reuses the stored instance ID and refuses duplicate local activation to avoid consuming extra slots.
- Release archives exclude `.env*`, `node_modules`, `.git`, `release/`, coverage, and existing archives, and include a SHA-256 manifest for every file.

## Release verification

The SHA-256 hash of the v1.2.0 ZIP uploaded to the Creem live product is listed in [CHANGELOG.md](./CHANGELOG.md). After downloading, verify it before extracting:

```sh
sha256sum paidcli-kit-1.2.0.zip
```

On Windows PowerShell:

```powershell
Get-FileHash -Algorithm SHA256 .\paidcli-kit-1.2.0.zip
```
