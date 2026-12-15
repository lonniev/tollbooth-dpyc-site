# Admin on tollbooth-dpyc.com

The Pages project is `tollbooth-dpyc-site`. This repo does not create or edit Cloudflare resources. After merge, add the binding and the secrets in the Pages project settings for **both Production and Preview**. `wrangler.jsonc` records the ids so local `wrangler pages dev` matches; the Git integration does not attach them for you.

## Binding

| Name | Kind | Value |
|---|---|---|
| `TOLLBOOTH_MAIL_ALIASES` | KV namespace | `5702d6013f2748ebb403bd14bc01206a` |

Account `858dd671dd36a5d62ddb03c1f305c64c`. The mail Worker `tollbooth-mail-filter` binds this same namespace as `ALIASES`. Do not rename either binding. The key is `aliases`. The Worker caches it for 60 seconds.

## Variables and secrets

Set these on the Pages project. Do not commit secret values.

| Name | Kind | What it is |
|---|---|---|
| `ADMIN_NPUBS` | variable | The Prime Authority npub, and nothing else. Confirm and set `ADMIN_NPUBS=npub1l94pd4qu4eszrl6ek032ftcnsu3tt9a7xvq2zp7eaxeklp6mrpzssmq8pf`. This repo does not set it. |
| `ADMIN_SESSION_SECRET` | secret | HMAC key for the admin session cookie. |
| `CF_EMAIL_ROUTING_TOKEN` | secret | API token scoped to **Email Routing Addresses Read** only. Destination writes fail closed without it. |
| `CF_ACCOUNT_ID` | variable | `858dd671dd36a5d62ddb03c1f305c64c`. Also set as a non-secret var in `wrangler.jsonc`. |

`npx wrangler types` regenerates the full workerd types locally. They are not committed.

The live book is already seeded. `docs/examples/mail-aliases.json` mirrors that shape and is not written to KV.

## Who may sign in

The only `prime_authority` in the registry is Lonnie VanZandt, `npub1l94pd4qu4eszrl6ek032ftcnsu3tt9a7xvq2zp7eaxeklp6mrpzssmq8pf`. That is the value for `ADMIN_NPUBS`. It is the same npub in:

- `members/prime/npub1l94pd4qu4eszrl6ek032ftcnsu3tt9a7xvq2zp7eaxeklp6mrpzssmq8pf.json` on `lonniev/dpyc-community`
- `GOVERNANCE.md` (“Current Prime Authority”)
- the live registry `members/read-only-lookup-cache.json` (updated 2026-12-05)
- this site’s `src/data/operators.json` and the author meta in `index.html`

`npub1fuhq0clgzhhkuhywe8c5hdnnkzlhedesy6e35x2aucz6xy9c6s6mhv7z` is a different member: role `authority`, display name “Tollbooth Authority”. A March 2026 network advisory called `npub1l94pd4…` the personal npub and that second key the operational Authority. The registry still gives the prime role to `npub1l94pd4…` only. Do not put the Tollbooth Authority npub in `ADMIN_NPUBS` unless you decide the advisory, not the registry, is the identity you want.

Public sources do not show this key in a browser extension or a published bunker. Operator hosts keep their own key in `TOLLBOOTH_NOSTR_OPERATOR_NSEC` on the server. Governance tells a person to sign with `nak` and not to reveal the secret. The admin page therefore offers three signers, and none of them is an nsec field:

1. A browser extension, if one is installed (NIP-07, via `@tollbooth-dpyc/web` `nip07Signer`).
2. A `bunker://` URL or NIP-05 bunker (NIP-46, via the package’s `connectBunker`). The key stays in the bunker.
3. `nak` on the machine that already has the key. The page shows `nak event -k 27235` with the URL, method, and payload hash. Paste the JSON event it prints. The secret never goes in the page.

