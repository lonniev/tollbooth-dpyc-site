# tollbooth-dpyc-site

Marketing site for [Tollbooth-DPYC](https://github.com/lonniev/tollbooth-dpyc) and Pricing Studio.

Live at **https://tollbooth-dpyc.com** (and `https://tollbooth-dpyc.org` redirects there).

## Stack

- Vite 5 + React 18 + TypeScript
- Tailwind 3 + `@tailwindcss/typography`
- `framer-motion` for entrance animations
- `lucide-react` for iconography
- Cloudflare Pages for hosting (auto-deploys from `main`)

## Develop

```bash
npm install
npm run fetch:members   # pull live DPYC community registry into src/data/operators.json (and regenerate public/llms.txt)
npm run dev             # http://localhost:5173
```

## Build

```bash
npm run build           # outputs to dist/
npm run preview         # preview the production build locally
```

`npm run build` typechecks, builds the client, renders each public route to its own
`dist/<route>/index.html`, and writes `dist/sitemap.xml`. It does not auto-fetch
members — run `npm run fetch:members` first if the registry snapshot is stale.
(Production builds on Cloudflare Pages run both via the configured build command.)

`/admin` is a noindex shell, not a crawled page. See `docs/admin.md` for sign-in
(the Tollbooth Authority npub proof), the KV binding, and the Pages secrets the
owner sets. Do not add a catch-all
`/* /index.html 200` to `_redirects`; it would shadow the prerendered files.

## Admin sign-in and the borrowed Authority MCP

tollbooth-dpyc.com has no MCP of its own. On 15 Dec 2026 Lonnie decided that admin sign-in may borrow the Tollbooth Authority MCP at `https://tollbooth-authority.fastmcp.app` to send the Secure Courier npub-proof DM and to answer `authority_check_proof_status`. That is acceptable here and has to stay explicit.

In general a Tollbooth front end must talk only to its own operator's MCP. It must not borrow another operator's. This site is a scoped exception because it is not an operator. If it gets its own MCP, change `operatorUrl` in `src/pages/AdminPage.tsx` and the proxy target in `functions/mcp.js`.

`/mcp` is not a general door onto the Authority. It forwards the MCP handshake (`initialize`, `ping`, `notifications/*`, and the GET/DELETE session traffic) and only these tool calls:

- `authority_request_npub_proof`
- `authority_receive_npub_proof`
- `authority_check_proof_status`

Any other `tools/call`, including the rest of the Authority catalog, is answered 403 here and is not sent upstream. `tools/list` is not forwarded either. The page names the three tools from the configured slug `authority`, so the gate does not need the list.

Consequences:

- An Authority outage makes admin sign-in fail closed. The public pages still serve.
- Sign-in depends on those proof tools working for an npub that is not a patron of the Authority. `ADMIN_NPUBS` is the allow-list. Today that is the Prime Authority npub `npub1l94pd4qu4eszrl6ek032ftcnsu3tt9a7xvq2zp7eaxeklp6mrpzssmq8pf`. It is a plain var in `wrangler.jsonc`, which Pages treats as the source of truth, so a dashboard edit of that var does not survive the next Git build. Secrets (`ADMIN_SESSION_SECRET`, and later `CF_EMAIL_ROUTING_TOKEN`) stay in the dashboard.
- Whatever price or rate limit the Authority puts on those tools applies to admin sign-in. They are unpriced proof tools today.

## Deploy: Cloudflare Pages

After buying the domain at Cloudflare and connecting this repo as a Pages project:

| Setting | Value |
|---|---|
| Production branch | `main` |
| Build command | `npm run fetch:members && npm run build` |
| Build output dir | `dist` |
| Root directory | `/` |
| Node version | 20 (`.node-version`; the Pages build image reads it) |

Cloudflare Pages edge-flattens the apex CNAME, so `tollbooth-dpyc.com` (apex) and
`www.tollbooth-dpyc.com` both work without an apex-redirect workaround.

## Redirect from .org → .com

The `.org` domain is in AWS Route 53. Cleanest setup is a redirect-only S3 bucket:

1. Create bucket `tollbooth-dpyc.org` in S3, **Static website hosting** → "Redirect requests for an object" → host `tollbooth-dpyc.com`, protocol `https`.
2. Create the same for `www.tollbooth-dpyc.org`.
3. Route 53 ALIAS records from both apex and `www.` to the corresponding S3 website endpoints.
4. (Optional) Front with CloudFront for HTTPS at apex; without CloudFront the redirect works on HTTP only at apex.

## Editing the marketing copy

Copy lives directly in the components under `src/components/` — no CMS, no backend.
Owner-voice rewrites land straight in the component that renders the section.

## Pricing Studio screenshots

The Pricing Studio section (`src/components/PricingStudio.tsx`) renders a screenshot
carousel (`src/components/PricingStudioCarousel.tsx`). To add, remove, or reorder screens,
edit the manifest at `src/data/pricing-studio-screens.json` and drop the matching image
into `public/pricing-studio/`. The carousel renders cleanly when an image is missing.
