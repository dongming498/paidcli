# Security and licensing model

This document explains what PaidCLI protects, what it does not, and how to operate it responsibly with Creem.

## No API key in the client

The CLI calls only Creem's public client license endpoints:

- `POST /v1/client/licenses/activate`
- `POST /v1/client/licenses/validate`
- `POST /v1/client/licenses/deactivate`

These endpoints take the license key alone and need no API key. PaidCLI never reads, stores, or ships a Creem secret key (`creem_...` or `creem_test_...`). Its only embedded identifiers are public ones: store ID, product ID, and product checkout link.

Creem returns keys only to client calls for products whose **“Let apps check keys without an API key”** switch is on. That switch is managed by the store owner in the Creem dashboard. If it is off, every call gets `404`, so the CLI explains that possibility in its error hint instead of misreporting the problem as a network failure.

## What the license gate does

- Activates a key on a device by calling `/activate` with the key and an `instance_name`, then stores Creem's returned instance ID (`lki_...`).
- Reuses a fresh verification for `validationTtlHours` to avoid unnecessary network calls.
- Revalidates stale state online with `{ key, instance_id }`.
- Grants Pro only when Creem answers `200` **and** `status === "active"`, `instance.status === "active"`, the instance ID matches the stored one, and `product_id` / `store_id` match the configured product.
- Treats a disabled or expired key, an inactive key, a deactivated instance, a foreign product/store, or a 404 as “not licensed”, removes the local cache, and denies Pro.
- Falls back to a bounded offline grace window only for network failures, timeouts, HTTP 429, and 5xx responses from Creem.
- Caps the offline grace window at `lastVerifiedAt + offlineGraceDays`, even if the cache's `offlineUntil` value was edited.
- Clears the local license on `deactivate`, and releases the device instance remotely when online.

> **Every activation creates a new Creem instance.** Sending another `/activate` with the same key and the same device name consumes another activation slot. The CLI avoids this by refusing to activate again locally while a license is active. Creem's own documentation also recommends storing and reusing the instance ID.

## What it does not do

PaidCLI is a commercial good-faith gate, not DRM. A determined user with control of their machine can:

- Modify the JavaScript source to skip the check.
- Edit the local cache or system clock.
- Extract and share a key until the activation limit is reached.
- Patch out network validation.

The cache uses per-user file permissions and chmod `0600` where supported, but it is not cryptographically bound to a machine. Client-side licensing cannot be made unbreakable when the whole program runs on the customer's computer.

If you need stronger enforcement:

- Put the valuable, server-side part of your product behind your own authenticated API.
- Use shorter `validationTtlHours` and `offlineGraceDays` for high-value licenses, accepting more offline friction.
- Keep activation limits modest (three devices is a common default).
- Disable or expire leaked keys in Creem; they are rejected at the next online validation.
- Use Creem's server-side `/v1/licenses/*` endpoints with your secret API key from your backend; never put that key in the client.
- Remember a deactivated device continues to work from a fresh local cache only until `validationTtlHours` passes (or until the user runs `--refresh`). Use `--refresh` or a shorter TTL when timely revocation matters.

## Storage and privacy

The license cache is stored at the OS-appropriate per-user config directory (see the README). It contains:

- License key and a masked display key
- Creem instance ID
- Store ID and product ID
- Device label and timestamps for activation, last verification, and offline grace end

The CLI does not store customer email addresses, payment data, or Creem API keys. The license key is stored locally because validation requires it. Treat the config directory as sensitive as any other credential store.

On activation, the CLI sends the license key, a device label (by default `{ProductName} on {hostname}`), and the public User-Agent to Creem. On validation and deactivation it sends the key and instance ID. It sends no repository contents, source code, or usage analytics.

`upgrade` opens or prints your Creem checkout URL. If `PAIDCLI_NO_BROWSER` is set or `CI` is present, it only prints the URL.

## Operational runbook

| Situation | Action |
| --- | --- |
| Customer replaced a laptop | On the old machine, run `license deactivate` if available. If it is lost, disable the old license key in Creem or contact Creem support to manage the instance, then sell/grant another key if needed. |
| Activation limit reached | The buyer can run `license deactivate` on another device to free a slot. If no device is reachable, disable the key or adjust the product's activation limit in Creem. |
| Key leaked publicly | Disable or rotate the key in Creem. Disabled keys fail validation at the next online check. |
| Refund or chargeback | Disable the key in Creem so future online validation fails. Offline installs may remain valid until the grace window ends. |
| Lost local license | Run `license activate <key>` on that device if a slot is free. |
| Offline user locked out | They need one successful online verification. Run `license status --refresh` after reconnecting. |
| Every key returns 404 | Confirm the product's “Let apps check keys without an API key” switch is on in the matching environment, and that the key is from the same test/live environment. |

## Supply chain and release hygiene

- The kit has zero runtime dependencies. Keep it that way unless you have a specific reason to add one.
- Do not commit `.env` files, Creem API keys, customer data, or local license caches. The included `.gitignore` and packaging script exclude common secret paths.
- The release ZIP builder writes a manifest with SHA-256 hashes. Compare the published hash with the downloaded ZIP before uploading it to Creem.
- Use a Creem API key only on your own machine or CI for catalog and file management. Use separate test and live keys.
- Run `npm test` on every change. Tests use a local mock and never need real keys.
- Review Creem's current terms, privacy policy, and security practices before selling to customers.
