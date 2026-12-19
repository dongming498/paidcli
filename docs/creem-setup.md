# Creem setup guide

This guide wires PaidCLI to [Creem](https://www.creem.io) as merchant of record. Creem handles checkout, tax, receipts, license keys, file delivery, and payouts. Your CLI talks only to Creem's public client license endpoints, so no API key is ever shipped to customers.

Creem is a practical choice for sellers in **mainland China**: its payout list includes China, with individual sellers paid through **Alipay** (businesses through a local bank account). See [Payouts](#payouts-for-mainland-china-sellers) below.

## What you need

- A Creem store. The kit ships configured for the PaidCLI live store (`sto_r60khBiXXPZJIWWoqaXdf`) and live product. For your own product, use your own store and replace the public IDs and checkout URL in `src/product.js`.
- Your finished kit ZIP from `npm run pack:kit`. It is written to `release/`.
- A verified seller account to take live payments. Only the human store owner can complete identity/business verification (KYC/KYB). Creem's dashboard normally asks for this under **Balances → Payout Account** before live mode is enabled.

> **Test and live are separate.** Test keys start with `creem_test_` and use `https://test-api.creem.io`; live keys start with `creem_` and use `https://api.creem.io`. Products, files, license keys, and buyers do not move between environments by themselves.

## 1. Claim or create your store

### If an agent created a sandbox for you

The agent saves two secrets locally, normally in `.creem/sandbox.json` or a private workspace file: `apiKey` (test key) and `claimToken`. Do not paste either into a public repo or shared chat.

1. Open <https://creem.io/claim> and sign in (this creates the account if needed).
2. Paste the `claimToken` from the private file.
3. Answer the three questions: store name, category, and country.
4. The sandbox store, its test products, and test data become yours. The test key keeps working for test mode.
5. To accept real payments, complete verification in the dashboard and switch to live mode. Get the live API key from **Dashboard → API Keys** (or **Developers**). Save it as `CREEM_API_KEY` in a secret store or local `.env`; never commit it.

An unclaimed sandbox expires seven days after creation, along with its claims.

### If you already have a store

Sign in at <https://www.creem.io>, switch the sidebar toggle to the environment you are configuring (test or live), and create or locate a store. Get the matching API key from **Dashboard → API Keys**.

## 2. Create the product and license keys

The quickest reliable path is the Creem dashboard, or `POST /v1/products` with your environment's API key. The kit's catalog was created with this payload (use a live key for live products):

```json
{
  "name": "PaidCLI Starter Kit",
  "description": "PaidCLI is a production-ready starter kit for selling command-line and agent tools...",
  "price": 2900,
  "currency": "USD",
  "billing_type": "onetime",
  "tax_category": "digital-goods-service",
  "external_id": "paidcli-starter-kit",
  "features": [
    {
      "type": "licenseKey",
      "external_id": "paidcli-license",
      "description": "PaidCLI Pro license",
      "license_key": { "activation_limit": 3, "expiry": null }
    }
  ]
}
```

Notes:

- Prices are in **cents**: `2900` = $29.00 USD. Supported currencies are USD and EUR.
- For a one-time digital kit, `billing_type` is `onetime`. `tax_category` cannot be changed after creation, so choose deliberately (`digital-goods-service` fits a downloadable developer kit).
- Keep `external_id` stable. With an `external_id`, `POST /v1/products` is an idempotent upsert, which makes scripts safe to re-run.
- `activation_limit: 3` allows three devices per key. Use `null` for unlimited activations; `expiry: null` means keys never expire.
- Create the product with a license-key feature first. Files are added in step 3.

After creating the product, copy:

- its **store ID** (`sto_...`) — find it in Dashboard settings or API responses;
- its **product ID** (`prod_...`);
- its **checkout link** (`product_url` from the response or the Share button in the dashboard).

The shipped kit uses these live values: `sto_r60khBiXXPZJIWWoqaXdf`, `prod_3VlNM39O22SjZfMULZmWKz`, and `https://www.creem.io/product/prod_3VlNM39O22SjZfMULZmWKz`. If you create your own product, your IDs will be different.

## 3. Upload and attach the kit ZIP

Creem's file upload is a three-step flow:

1. **Create the upload** with `POST /v1/files`. Send the filename, `content_type: "application/zip"`, exact `size` in bytes, base64-encoded SHA-256 of the file, and `purpose: "product_file"`. Save the returned `upload_url`, `upload_fields`, and upload `id`.
2. **Upload the bytes** by sending `multipart/form-data` to `upload_url`: add every `upload_fields` entry first, then the file last in a field named `file`. Send the same `Content-Type` you declared. The upload must be exactly the declared size and hash.
3. **Confirm** with `POST /v1/files/{id}/confirm`. The returned file has the confirmed id; keep it.

Then attach the file to the product as a `file` feature:

```json
{
  "features": [
    {
      "type": "file",
      "external_id": "paidcli-files",
      "description": "PaidCLI Starter Kit ZIP",
      "file": { "files": [{ "id": "file_FROM_STEP_3" }] }
    }
  ]
}
```

Send this to `PATCH /v1/products/{product_id}`. Remember that on update, `features` is the complete set of types included in the request. Include the existing license-key feature (with its `id` and `external_id`) alongside the new file feature so both are kept. Read the product back with `GET /v1/products/{id}` to confirm both features are present.

The kit's live product uses the file `paidcli-kit-1.2.0.zip`. Upload your own built ZIP when you make the product yours. Every buyer then sees the file and their license key on the Creem confirmation page, in their receipt, and in the customer portal.

## 4. Turn on app license checks

In the dashboard, open **Products → your product → Delivery**, find the license-key feature, and enable **“Let apps check keys without an API key”**.

This switch starts off and is **not copied** when you duplicate a product or move from test to live. Turn it on separately in test mode and in live mode. Until it is on, every call to `/v1/client/licenses/*` returns `404`, even for valid keys. PaidCLI's error hint points to this setting.

The CLI only calls these public client endpoints with the key alone:

- `POST /v1/client/licenses/activate` — `{ "key": "...", "instance_name": "device label" }`; creates a device instance and stores `instance.id`. Every activation consumes a slot, even with a repeated name.
- `POST /v1/client/licenses/validate` — `{ "key": "...", "instance_id": "lki_..." }`. Creem returns `200` even when a key is unusable, so the CLI checks `license.status === "active"`, `license.instance.status === "active"`, and `license.product_id` (and `store_id` when present).
- `POST /v1/client/licenses/deactivate` — `{ "key": "...", "instance_id": "lki_..." }`; frees the slot.

No access token or API key is embedded. Never put a Creem API key in `src/product.js` or anywhere in the distributed CLI.

## 5. Configure the CLI and site

Edit `src/product.js`:

```js
apiBaseUrl: 'https://api.creem.io',         // live; use https://test-api.creem.io for test keys
storeId: 'sto_YOUR_STORE',
productId: 'prod_YOUR_PRODUCT',
checkoutUrl: 'https://www.creem.io/payment/prod_YOUR_PRODUCT',
```

These IDs and the checkout link are public. You can temporarily override them without editing the file:

| Variable | Purpose |
| --- | --- |
| `PAIDCLI_STORE_ID` | Override `storeId` |
| `PAIDCLI_PRODUCT_ID` | Override `productId` |
| `PAIDCLI_API_BASE_URL` | Switch between `https://test-api.creem.io` and `https://api.creem.io` |
| `PAIDCLI_CHECKOUT_URL` | Override the checkout link |
| `PAIDCLI_VALIDATION_TTL_HOURS` | Hours a successful validation is trusted before revalidating (default 24) |
| `PAIDCLI_OFFLINE_GRACE_DAYS` | Days allowed offline after the last successful validation (default 7) |
| `PAIDCLI_HOME` | Override the per-user license cache directory |
| `PAIDCLI_LICENSE_KEY` | Supply a key to `license activate` without putting it in shell history |
| `PAIDCLI_NO_BROWSER` | Set `1` to stop `upgrade` from opening a browser |

Update the checkout links in `site/index.html` (seven purchase links, search for `creem.io`) and update the price text if you change the price. The storefront shipped in this kit is the reference storefront itself, so it shows the sandbox product link until you replace it with your own live link.

## 6. Test the complete loop in sandbox

1. Use the test product link (`https://www.creem.io/test/product/prod_...`) or create a checkout session with your test key.
2. Pay with Creem's test card `4111 1111 1111 1111`, any future expiry date, any CVV, and any billing information. (Declined-card and insufficient-funds test cards are listed in Creem's Test Mode docs.) In test mode, confirmation emails are not sent to buyers, so stay on the confirmation page.
3. Copy the license key from the order confirmation page or customer portal.
4. Run:

   ```sh
   node bin/paidcli.js license activate <key>
   node bin/paidcli.js license status --json
   node bin/paidcli.js audit . --json
   ```

   With a valid key, `audit --json` reports `"plan": "pro"` and ten checks. Without one it reports `"plan": "free"` and two checks.
5. Test three device activations (use three different `PAIDCLI_HOME` directories), confirm the fourth is rejected with a clear limit message, and confirm `license deactivate` frees a slot.
6. Disable or expire a test key in the Creem dashboard and confirm `license status --refresh` denies it after revalidation. (Fresh cached state can stay valid until `validationTtlHours` elapses; use `--refresh` to force a check.)
7. Remove network access after a verified activation and confirm the CLI allows use during the offline grace window, then denies after it expires.

Before testing client license calls, make sure step 4's “Let apps check keys without an API key” switch is on in test mode.

## 7. Go live

Test and live are separate:

1. Complete Creem's seller verification for your account (identity or business verification and payout details). Creem decides the categories you can sell; this is a developer toolkit and digital download, not a restricted category.
2. Switch the dashboard to live mode (not Test Mode) or use your live API key against `https://api.creem.io`.
3. Create the product and attach the license-key and file features again in live mode, or use the same `external_id` upsert logic with your live key. Upload the ZIP in live mode too; test files do not move to live.
4. Turn on **“Let apps check keys without an API key”** for the live product.
5. Copy the live store ID, product ID, and live checkout URL (`product_url`) into `src/product.js` and update the checkout link in `site/index.html`.
6. Make one real (or live-mode) purchase and run `license activate` + `audit` with the delivered key. Confirm the ZIP downloads correctly.
7. Only then remove any “preview store” or “payments not live yet” notices from your site and README.

## Payouts for mainland China sellers

Creem's official payout documentation (checked December 2026) lists China as a supported seller country:

- **Individual sellers in China:** paid out through **Alipay**. Limits: up to **50,000 CNY per payout** and roughly **300,000–600,000 CNY per year**, subject to Creem's current terms.
- **Business sellers in China:** paid out to a local bank account. Bank transfer is available across supported countries.
- **Payout fees:** 7 USD/EUR or 1% of the payout amount, whichever is higher. A 2% USDC-on-Polygon option may also be available.
- **Schedule:** payouts run twice a month (the 1st and 15th); the minimum balance to request is 50 USD/EUR. Payments may be held 7–12 days for risk assessment before becoming withdrawable.
- **Platform fee:** the standard rate shown in Creem's docs is 3.9% + $0.40 per transaction, deducted from the gross order alongside applicable tax mechanics. Check <https://www.creem.io/pricing> for current rates.

This contrasts with Polar, which uses Stripe Connect Express and does not list mainland China among its payout countries. A mainland bank-issued Mastercard does not change that, and Creem does not need your Mastercard for payouts: your Alipay account is the individual payout route in China.

Only the store owner can complete verification and set the payout account. Confirm the final options in your own dashboard; platform terms and country lists can change.

## Optional: creating a test checkout session with curl

Use the test API and test key for experiments. Never commit the key.

```sh
curl -sS -X POST https://test-api.creem.io/v1/checkouts \
  -H "x-api-key: $CREEM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": "prod_YOUR_TEST_PRODUCT",
    "success_url": "https://your-site.example/thanks"
  }'
```

The response includes `checkout_url`. If you set a `success_url`, the confirmation page no longer shows the license key; show it on your own page or point buyers to the email receipt/customer portal. For this reason the kit's storefront uses the product's static payment link, which keeps buyers on Creem's confirmation page where the key and file are visible immediately. The static product link is the simplest option and needs no server.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `CONFIG_ERROR` on activate | Placeholder IDs still in `src/product.js` | Set `storeId` and `productId`, or pass `PAIDCLI_*` overrides. |
| `LICENSE_REJECTED` with 404 on activate or validate | Key/instance unknown, wrong environment, or the app license switch is off | Confirm you use the same environment's key, IDs, and API host; turn on **Let apps check keys without an API key** for that product. |
| `ACTIVATION_REJECTED` with 400 and a limit message | Three device activations already used | Deactivate another device with `license deactivate` or contact Creem support if a device is unreachable. |
| `ACTIVATION_REJECTED` with 400, key disabled or expired | Key was turned off or reached expiry | Check the key in the Creem dashboard/customer portal. |
| Status is `invalid` with “deactivated” | This device was deactivated in Creem or `license deactivate` succeeded elsewhere | Run `license activate <key>` again to create a new device instance. |
| Status is `config-mismatch` | Saved license belongs to another store/product | Run `license deactivate --local`, then activate with the key for this product. |
| `CREEM_UNAVAILABLE` or `NETWORK_ERROR` | Creem or your connection is down, or rate limit | Previously verified installs keep working during the offline grace window. Retry later. |
| File download missing after purchase | File feature not attached, or removed/archived | Reattach the confirmed file id to the product; confirm the ZIP exists in the same environment as the product. |
| Checkout unavailable or payments failing | Seller verification not complete, or test/live mismatch | Complete Creem verification; use live product and live links for real customers. |

## What about webhooks?

You do not need a webhook server for this kit. The CLI validates keys against Creem when needed, and Creem delivers the file and license key through the confirmation page, receipt, and customer portal. Webhooks are useful only if you later add your own accounts or entitlements that must stay synced with orders, refunds, or subscriptions.
