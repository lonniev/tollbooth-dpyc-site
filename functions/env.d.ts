// Ambient types for the Pages Functions. Bindings match wrangler.jsonc.
// Regenerate the full workerd types with `npx wrangler types` when bindings change;
// that output is local and is not committed.
interface Env {
  TOLLBOOTH_MAIL_ALIASES: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string): Promise<void>;
  };
  CF_ACCOUNT_ID: string;
  ADMIN_NPUBS?: string;
  ADMIN_SESSION_SECRET?: string;
  CF_EMAIL_ROUTING_TOKEN?: string;
}

type PagesFunction<E = Env> = (context: {
  request: Request;
  env: E;
}) => Response | Promise<Response>;
