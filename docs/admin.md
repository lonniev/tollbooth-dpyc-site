# Admin on tollbooth-dpyc.com

The Pages project is `tollbooth-dpyc-site`. This repo does not create or edit Cloudflare resources. `pages_build_output_dir` in `wrangler.jsonc` makes that file the source of truth for Pages config. Each Git build replaces the project's plain-text vars with the `vars` in the file. A plain var set only in the dashboard, including `ADMIN_NPUBS` and `NODE_VERSION`, is wiped. Secrets are not.

## Binding

| Name | Kind | Value |
|---|---|---|
| `TOLLBOOTH_MAIL_ALIASES` | KV namespace | `5702d6013f2748ebb403bd14bc01206a` |

Account `858dd671dd36a5d62ddb03c1f305c64c`. The mail Worker `tollbooth-mail-filter` binds this same namespace as `ALIASES`. Do not rename either binding. The key is `aliases`. The Worker caches it for 60 seconds.

## Variables and secrets

Plain vars live in `wrangler.jsonc`. Secrets stay in the Pages dashboard for both Production and Preview. Do not commit secret values.

Top-level `vars` apply to production and to preview. The file has no `env.production` or `env.preview` block. Those would override the top level, and `vars` and `kv_namespaces` are non-inheritable, so an override has to repeat every binding. [Pages Wrangler configuration](https://developers.cloudflare.com/pages/functions/wrangler-configuration/).

| Name | Where | What it is |
|---|---|---|
| `ADMIN_NPUBS` | `wrangler.jsonc` `vars` | The Prime Authority npub, `npub1l94pd4qu4eszrl6ek032ftcnsu3tt9a7xvq2zp7eaxeklp6mrpzssmq8pf`. Public. Change it in this file, not the dashboard. |
| `CF_ACCOUNT_ID` | `wrangler.jsonc` `vars` | `858dd671dd36a5d62ddb03c1f305c64c`. |
| `ADMIN_SESSION_SECRET` | dashboard secret | HMAC key for the admin session cookie. |
| `CF_EMAIL_ROUTING_TOKEN` | dashboard secret | API token scoped to **Email Routing Addresses Read** only. Destination writes fail closed without it. |

Node 20 is pinned by `.node-version` in the repo. The Pages build image reads that file (or `.nvmrc`). Do not set `NODE_VERSION` as a project var; the next Git build would wipe it. [Build image](https://developers.cloudflare.com/pages/configuration/build-image/#override-default-versions).

`npx wrangler types` regenerates the full workerd types locally. They are not committed.

The live book is already seeded. `docs/examples/mail-aliases.json` mirrors that shape and is not written to KV.

## Who may sign in

The only `prime_authority` in the registry is Lonnie VanZandt, `npub1l94pd4qu4eszrl6ek032ftcnsu3tt9a7xvq2zp7eaxeklp6mrpzssmq8pf`. That is the value for `ADMIN_NPUBS`. It is the same npub in:

- `members/prime/npub1l94pd4qu4eszrl6ek032ftcnsu3tt9a7xvq2zp7eaxeklp6mrpzssmq8pf.json` on `lonniev/dpyc-community`
- `GOVERNANCE.md` (“Current Prime Authority”)
- the live registry `members/read-only-lookup-cache.json` (updated 2026-12-05)
- this site’s `src/data/operators.json` and the author meta in `index.html`

`npub1fuhq0clgzhhkuhywe8c5hdnnkzlhedesy6e35x2aucz6xy9c6s6mhv7z` is a different member: role `authority`, display name “Tollbooth Authority”. A March 2026 network advisory called `npub1l94pd4…` the personal npub and that second key the operational Authority. The registry still gives the prime role to `npub1l94pd4…` only. Do not put the Tollbooth Authority npub in `ADMIN_NPUBS` unless you decide the advisory, not the registry, is the identity you want.

## How an admin signs in

The same way every other Tollbooth DPYC front end does. This site does not issue its own challenge, and it does not accept a pasted `nak` event, a browser-extension signature, or a bunker URL.

The page renders `NpubGate` from `@tollbooth-dpyc/web`. Good Earth does the same in `frontend/src/App.tsx`, after `configureTollbooth` in `frontend/src/main.tsx`. This site's configuration is the same shape:

| Field | Value |
|---|---|
| slug | `authority` |
| app name | `Tollbooth Authority` |
| `mcpUrl` | `/mcp` |
| `operatorUrl` | `https://tollbooth-authority.fastmcp.app` |

The gate's own heading uses that app name. Its stock line says "{{appName}} is an operator", and the Authority is the operator that issues the proof. The marketing site is not an operator.

`functions/mcp.js` is the package's `makeMcpProxy`, the same proxy as `frontend/functions/mcp.js` in Good Earth, aimed at `https://tollbooth-authority.fastmcp.app/mcp`. Borrowing that MCP is a scoped exception for this site, which has no MCP of its own. The proxy forwards only the three npub-proof tools (plus the MCP handshake). See the README section "Admin sign-in and the borrowed Authority MCP".

That operator is the Tollbooth Authority. `src/tollbooth_authority/server.py` in `lonniev/tollbooth-authority` calls `register_standard_tools(mcp, "authority", …)` and sets `holder_auth_url` to that origin, so `request_npub_proof`, `receive_npub_proof`, and `check_proof_status` are the tools the gate and this site call. The tool name on the wire is `authority_check_proof_status`. The Oracle at `https://dpyc-oracle.fastmcp.app` does not register those tools, so this site does not ask it for a proof.

1. Open `/admin`, enter the npub, and let the gate connect this tab to the Authority as a holder. It calls `request_npub_proof`.
2. Answer the Secure Courier DM from your Nostr client. The gate then calls `receive_npub_proof` once. Do not repeat that step; it drains the relay.
3. The Authority reports that this connection holds the npub (`status: "valid"`).
4. The Pages function asks the Authority again, forwarding the `Authorization` the library already built: the holder bearer, or a request `@tollbooth-dpyc/web` `signRequest` signed when the gate's session key is what proved the npub. This site does not verify that signature.
5. When the status is `valid` and the npub is in `ADMIN_NPUBS`, the function sets `dpyc_admin`: HttpOnly, Secure, SameSite=Strict, two hours, HMAC-signed with `ADMIN_SESSION_SECRET`. Any other proven npub is refused. A missing proof, an Authority that does not answer, or a missing `ADMIN_NPUBS` or `ADMIN_SESSION_SECRET` fails closed.

The gate also offers the fleet's in-browser session key. This page never reads or stores that secret. When that path is used, the library signs the Authority call and the Authority is what accepts it.

No new Pages variable or secret. The Authority URL is fixed in the repo the same way each operator front end fixes its own. The alias editor, the verified-destination check, and the fail-closed token behavior are unchanged.

