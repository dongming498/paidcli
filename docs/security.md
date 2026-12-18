# Security and licensing model

This document explains what PaidCLI protects, what it does not, and how to operate it responsibly.

## No secret in the client

The CLI calls Polar's public customer-portal endpoints:

- `POST /v1/customer-portal/license-keys/activate`
- `POST /v1/customer-portal/license-keys/validate`
- `POST /v1/customer-portal/license-keys/deactivate`

These endpoints require only the license key and your **public** organization ID (and benefit ID for validation). They do not accept or need an access token. PaidCLI never reads, stores, or ships `POLAR_ACCESS_TOKEN` or any webhook secret.

Your organization ID and benefit ID are visible in the client. That is expected: they identify which license server and product the key belongs to, not grant access to your Polar account. Never add an organization access token to `src/product.js`, the site, tests, or a distributed archive.

## What the license gate does

- Activates a key on a device and stores the activation ID locally.
- Reuses a fresh verification for `validationTtlHours` to avoid unnecessary network calls.
- Revalidates stale state online with the key, organization ID, benefit ID, activation ID, and activation conditions.
- Treats a 400, 403, or 404 from validation as "not licensed" and removes the local cache.
- Falls back to a bounded offline grace window only for network failures, timeouts, HTTP 429, and 5xx responses from Polar.
- Caps the offline grace window at `lastVerifiedAt + offlineGraceDays`, even if the cache's `offlineUntil` value is edited.
- Clears the local license on `deactivate`, and releases the activation slot remotely when online.

## What it does not do

PaidCLI is a commercial good-faith gate, not DRM. A determined user with control of their machine can:

- Modify the JS source to skip the check.
- Edit the local cache or clock.
- Extract and share a key until the activation limit is reached.
- Patch out network validation.

The cache uses per-user file permissions and chmod `0600` where supported, but it is not cryptographically bound to a machine. There is no hardware fingerprint. Client-side licensing cannot be made unbreakable when the entire program runs on the customer's computer.

If you need stronger enforcement:

- Put the valuable, server-side part of your product behind your own authenticated API.
- Use shorter `validationTtlHours` and `offlineGraceDays` for high-value licenses (at the cost of more offline friction).
- Keep activation limits modest (three devices is a common default) and enable customer self-service deactivation.
- Rotate leaked keys and revoke abusive customers in Polar.
- Use Polar's server-side `/v1/license-keys/*` endpoints with an organization access token if your backend needs to check entitlements; never expose that token to clients.

## Storage and privacy

The license cache is stored at the OS-appropriate per-user config directory (see the README). It contains:

- License key and masked display key
- Activation ID and device label
- Organization and benefit IDs
- Activation conditions
- Timestamps for activation, last verification, and offline grace end

The CLI does not store customer email addresses, payment data, or Polar access tokens. The license key is stored locally because validation requires it. Treat the config directory as sensitive as any other credential store.

The CLI sends the license key, public organization ID, public benefit ID, activation ID, conditions, and (on activation) a device label/hostname to Polar. It sends no repository contents, source code, or usage analytics.

`upgrade` opens or prints your Polar checkout URL. If `PAIDCLI_NO_BROWSER` is set or `CI` is present, it only prints the URL.

## Activation conditions and product versions

By default, activations carry `{ product: 'paidcli', major: 1 }`. Changing the conditions in a later version does not migrate existing activations: their stored conditions are sent on validation, while new activations use the new conditions. If you intentionally need to invalidate old activations, rotate the license-key benefit or create a new benefit and product version. Document that before doing it.

## Operational runbook

| Situation | Action |
| --- | --- |
| Customer replaced a laptop | Ask them to use **Customer Portal → license key → deactivate** the old device, or deactivate locally on the old machine if they still have it. |
| Activation limit reached | Release an unused activation in the customer portal, or raise the limit on the benefit. |
| Key leaked publicly | Disable or rotate the key in Polar. Rotated/revoked keys fail validation at the next online check. |
| Refund or chargeback | Polar updates the customer's benefits; revoke the grant or disable the key so future online validation fails. Offline installs may remain valid until the grace window ends. |
| Lost local license | Re-activate on the same device if a slot is available, or free one in the portal first. |
| Offline user locked out | They need one successful online verification. Use `license status --refresh` after reconnecting. |

## Supply chain and release hygiene

- The kit has zero runtime dependencies. Keep it that way unless you have a specific reason to add one.
- Do not commit `.env` files, Polar tokens, customer data, or local license caches. The included `.gitignore` and packaging script exclude common secret paths.
- The release ZIP builder writes a manifest with SHA-256 hashes. Compare the published hash with the downloaded ZIP before uploading to Polar.
- Use a private, permission-scoped Polar access token only on your own machine or CI for catalog management. Use separate sandbox and production tokens.
- Run `npm test` on every change. Tests use a local mock and never need real keys.
- Review Polar's current terms, privacy policy, and security practices before selling to customers.
