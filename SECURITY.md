# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.x | Yes |

## Reporting a vulnerability

Please do not include exploit details, license keys, Polar access tokens, customer information, or other sensitive data in a public GitHub issue.

Open a minimal issue at <https://github.com/dongming498/paidcli/issues> saying that you would like to report a security issue, and we will arrange a private channel for the details. Include the affected file or command, the version, and the impact once a private channel is available.

## Scope

In scope:

- The PaidCLI CLI source and tests shipped in the kit.
- License cache handling, activation/validation logic, and local file behavior.
- The storefront template's client-side code and any secrets accidentally exposed in the public repository or release archive.

Out of scope:

- Polar's platform, API, checkout, and dashboard (report those to Polar).
- Vulnerabilities that require modifying the user's own machine or patching the client-side JavaScript.
- The documented limitation that a determined user can bypass client-side license checks. See [docs/security.md](./docs/security.md).

## Design notes

- The CLI never contains or reads a Polar organization access token. It calls only the unauthenticated customer-portal license endpoints.
- Only public identifiers (organization ID, benefit ID, checkout URL) are embedded in the client.
- License validation rejects on 400/403/404 and falls back to offline grace only for network failures, timeouts, HTTP 429, or 5xx responses. Grace is capped at the last successful verification plus `offlineGraceDays`.
- Release archives exclude `.env*`, `node_modules`, `.git`, `release/`, coverage, and existing archives, and include a SHA-256 manifest for every file.

## Release verification

The SHA-256 hash of the v1.0.0 ZIP uploaded to Polar is listed in [CHANGELOG.md](./CHANGELOG.md). After downloading, verify it before extracting:

```sh
sha256sum paidcli-kit-1.0.0.zip
```

On Windows PowerShell:

```powershell
Get-FileHash -Algorithm SHA256 .\paidcli-kit-1.0.0.zip
```
