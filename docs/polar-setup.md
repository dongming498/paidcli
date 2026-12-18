# Polar setup guide

This guide wires PaidCLI to [Polar](https://polar.sh) as merchant of record. Polar handles checkout, tax, invoices, license keys, and file delivery. Your CLI talks only to Polar's public license endpoints.

> Use **sandbox** first. Sandbox and production are separate worlds with separate accounts, organizations, products, and keys. Nothing carries over automatically.

## What you need

- A Polar organization (create one at <https://polar.sh>; use <https://sandbox.polar.sh> to test first).
- Your finished kit ZIP. Build it with `npm run pack:kit`; it is written to `release/`.
- A payment account for real payouts. Only the organization owner can complete identity verification and connect a payout account.

## 1. Create the license-key benefit

In the dashboard, open **Catalog → Benefits → Create Benefit → License Keys**.

| Setting | Recommended value | Why |
| --- | --- | --- |
| Description | `PaidCLI Pro license` | Shown to customers on the product. |
| Key prefix | `PAID` (or your brand) | Makes keys easy to recognize in support. |
| Limit Activations | `3` | One key works on a laptop, a desktop, and CI; old devices can be released. |
| Allow customers to deactivate instances | On | Customers can help themselves from the Polar customer portal; you do not need a support ticket for every laptop upgrade. |
| Expires | Off for a one-time Pro license | A one-time purchase stays valid. Turn this on only if you deliberately sell time-limited keys. |
| Visibility | Visible | Customers must be able to see the key in the portal and receipt. |

Copy the benefit ID. You will put it in `src/product.js` as `benefitId`.

If you later turn off activation limits, set `useActivations: false` in `src/product.js`. The CLI will then call `/validate` directly, because Polar rejects `/activate` for benefits without activations.

## 2. Create the download benefit

Create **Catalog → Benefits → Create Benefit → File Downloads** and upload your `release/paidcli-kit-<version>.zip`. Give it a clear description such as `PaidCLI Starter Kit (source, tests, site, docs)`.

Every buyer receives the file in the Polar customer portal and confirmation email. When you publish a new version, replace the file on this benefit so new and returning customers can download the latest version.

You can also sell without a file benefit if your product is delivered another way. This kit assumes the buyer receives both a license key and the ZIP.

## 3. Create the one-time product

Open **Catalog → Products → Create Product**.

1. Choose a one-time product (do not set a recurring interval).
2. Name it, for example, `PaidCLI Starter Kit`.
3. Choose a price. The launch price used by the public site is **$29 USD**; adjust it to your own positioning.
4. Attach both benefits from steps 1 and 2.
5. Keep visibility public so the checkout link can sell it.

Polar's merchant-of-record fee and payment processing costs are deducted from sales. Check the current fee schedule in your Polar dashboard before setting your price. The kit does not hardcode a checkout price; Polar owns the price shown at checkout.

## 4. Create a checkout link

Open **Catalog → Checkout Links → Create Link**.

- Products: select your PaidCLI product.
- Label: `Public pricing page`.
- Success URL (optional): the URL of your storefront's thank-you or pricing section. Polar lets you append `checkout_id={CHECKOUT_ID}` if you want to inspect the completed session from your own page.
- Leave discount codes enabled if you plan to run launch discounts.

Copy the checkout link URL. You will put it in `src/product.js` as `checkoutUrl` and in the storefront buttons (`site/index.html`).

## 5. Configure the CLI and site

Edit `src/product.js`:

```js
apiBaseUrl: 'https://api.polar.sh',       // or https://sandbox-api.polar.sh while testing
organizationId: 'YOUR_ORGANIZATION_ID',
benefitId: 'YOUR_LICENSE_BENEFIT_ID',
checkoutUrl: 'https://polar.sh/...',
```

These three values are public identifiers. **Never put a Polar access token, client secret, or webhook secret in `src/product.js` or anywhere in the CLI.**

Do not commit personal or customer data. The only reason this kit needs no secret is that license activation and validation use Polar's unauthenticated customer-portal endpoints.

### Optional: environment overrides

Useful for a staging organization, CI, or a quick smoke test without editing the file:

| Variable | Purpose |
| --- | --- |
| `PAIDCLI_ORGANIZATION_ID` | Override `organizationId` |
| `PAIDCLI_BENEFIT_ID` | Override `benefitId` |
| `PAIDCLI_API_BASE_URL` | Override the API host, e.g. sandbox |
| `PAIDCLI_CHECKOUT_URL` | Override the checkout URL |
| `PAIDCLI_USE_ACTIVATIONS` | Set `false` for benefits without activation limits |
| `PAIDCLI_VALIDATION_TTL_HOURS` | Hours a successful validation is trusted before revalidating |
| `PAIDCLI_OFFLINE_GRACE_DAYS` | Days allowed offline after the last successful validation |
| `PAIDCLI_HOME` | Override the per-user license cache directory |
| `PAIDCLI_LICENSE_KEY` | Pass a key to `license activate` without putting it in shell history |
| `PAIDCLI_NO_BROWSER` | Set `1` to stop `upgrade` from opening a browser |

## 6. Test the complete loop in sandbox

1. Set `apiBaseUrl` to `https://sandbox-api.polar.sh`, or prefix commands with `PAIDCLI_API_BASE_URL=https://sandbox-api.polar.sh`.
2. Open your sandbox checkout link and pay with Stripe's test card `4242 4242 4242 4242`, any future expiry, and any CVC. Use an email address on a real domain that you control (Polar rejects `example.com`). In sandbox, receipts are delivered only to organization members; `+test` aliases of a member's address are convenient.
3. After checkout, open the customer portal from the confirmation page and copy the license key.
4. Activate it locally:

   ```sh
   node bin/paidcli.js license activate PAID-...
   node bin/paidcli.js license status --json
   node bin/paidcli.js audit . --json
   ```

   With a valid license, `audit --json` reports `"plan": "pro"` and ten checks. Without one, it reports `"plan": "free"` and two checks.
5. Deactivate and confirm the key works on a new activation:

   ```sh
   node bin/paidcli.js license deactivate --json
   node bin/paidcli.js license activate PAID-...
   ```
6. Activate on three separate store directories (simulate three devices with different `PAIDCLI_HOME` values) and confirm the fourth is rejected locally with a clear error. Release one device and retry.
7. Open the customer portal and verify both the license key and the ZIP download are visible.

If you change the product or organization, check that the `organizationId` and `benefitId` belong to the same environment. A production key will not validate against a sandbox benefit, and vice versa.

## 7. Go live

Production is a separate setup:

1. Create or sign in to your production Polar organization at <https://polar.sh>.
2. Complete Polar's account review. It normally requires identity verification, a support email, a product, a working checkout, and a payout account. Only the account owner can do this; Polar may review the account before enabling live payments.
3. Recreate the benefits, product, and checkout link in production. Copy the new IDs.
4. Update `src/product.js` to `https://api.polar.sh`, the production `organizationId`, `benefitId`, and production `checkoutUrl`. Update checkout buttons in `site/`.
5. Re-run the smoke test from step 6 using the production checkout. Do not leave test keys or sandbox IDs in the shipped kit.
6. Submit the site/repo and tell people where to buy and how to get support.

Checkout in production cannot accept real money until Polar approves the organization. Do not advertise a live sale button before that approval.

## Reference: creating the catalog with an organization access token

Manage the catalog from your own machine or a trusted server with an organization access token. Never ship this token in the CLI. The API base is `https://api.polar.sh/v1` for production and `https://sandbox-api.polar.sh/v1` for sandbox; send `Authorization: Bearer $POLAR_ACCESS_TOKEN` and `Polar-Version: 2026-10`.

```sh
# 1) License benefit with three device activations
curl -sS -X POST "$POLAR_API/benefits/" \
  -H "Authorization: Bearer $POLAR_ACCESS_TOKEN" \
  -H "Polar-Version: 2026-10" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "license_keys",
    "description": "PaidCLI Pro license",
    "properties": {
      "prefix": "PAID",
      "activations": { "limit": 3, "enable_customer_admin": true }
    }
  }'

# 2) One-time product with a fixed USD price (2900 = $29.00)
curl -sS -X POST "$POLAR_API/products/" \
  -H "Authorization: Bearer $POLAR_ACCESS_TOKEN" \
  -H "Polar-Version: 2026-10" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "PaidCLI Starter Kit",
    "description": "Licensing, checkout, and launch kit for command-line tools.",
    "prices": [{ "amount_type": "fixed", "price_amount": 2900, "price_currency": "usd" }]
  }'

# 3) Attach benefits (use the benefit and product IDs returned above)
curl -sS -X POST "$POLAR_API/products/$PRODUCT_ID/benefits" \
  -H "Authorization: Bearer $POLAR_ACCESS_TOKEN" \
  -H "Polar-Version: 2026-10" \
  -H "Content-Type: application/json" \
  -d '{ "benefits": ["'"$LICENSE_BENEFIT_ID"'", "'"$DOWNLOAD_BENEFIT_ID"'"] }'

# 4) Reusable checkout link
curl -sS -X POST "$POLAR_API/checkout-links/" \
  -H "Authorization: Bearer $POLAR_ACCESS_TOKEN" \
  -H "Polar-Version: 2026-10" \
  -H "Content-Type: application/json" \
  -d '{
    "payment_processor": "stripe",
    "products": ["'"$PRODUCT_ID"'"],
    "label": "Public pricing page"
  }'
```

The dashboard remains the simplest path for uploading the ZIP and creating the download benefit. API shapes can evolve; if a payload is rejected, use the current Polar dashboard or API reference as the source of truth.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `CONFIG_ERROR` on activate | Placeholder IDs still in `src/product.js` | Set both IDs, or pass the `PAIDCLI_*` overrides. |
| `ACTIVATION_REJECTED` with 403 | Activation limit reached, key revoked/expired, or the benefit has no activation limit | Release a device in the customer portal, or set `useActivations: false` if this benefit does not use activations. |
| `LICENSE_REJECTED` with 404 on validate | Key revoked/disabled, or environment IDs do not match | Confirm the key is from the same environment and activate it again. |
| `POLAR_REQUEST_REJECTED` with 422 | Usually an ID from another environment or wrong organization/benefit pairing | Copy IDs from the same Polar environment and update `src/product.js`. |
| `POLAR_UNAVAILABLE` or `NETWORK_ERROR` | Polar or your connection is down | Previously verified installs keep working for the offline grace window. Retry later. |
| Checkout says it cannot accept payments | Production organization is not approved yet | Complete Polar's account review first. |

## What about webhooks?

You do not need a webhook server for this kit. The CLI validates keys directly with Polar, and Polar delivers files through the customer portal. Webhooks are useful only if you later add your own accounts, dashboards, or entitlements that must stay synced with orders and subscriptions.
