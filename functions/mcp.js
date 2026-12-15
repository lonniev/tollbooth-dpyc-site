// Cloudflare Pages Function: /mcp → the Tollbooth Authority on Horizon.
// Same proxy every operator front end uses. See docs/admin.md.
import { makeMcpProxy } from '@tollbooth-dpyc/web/pages-proxy';

export const onRequest = makeMcpProxy('https://tollbooth-authority.fastmcp.app/mcp');
