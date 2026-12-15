import { motion } from 'motion/react';
import { ArrowRight, Plus } from 'lucide-react';
import operatorsData from '../data/operators.json';

type Service = {
  name?: string;
  url?: string;
  product_url?: string;
  description?: string;
};

type Member = {
  npub?: string;
  role?: string;
  status?: string;
  display_name?: string;
  member_since?: string;
  services?: Service[];
  notes?: string;
};

const { fetched_at, registry_updated_at, collection_url, members } = operatorsData as {
  fetched_at: string | null;
  registry_updated_at?: string | null;
  collection_url?: string;
  members: Member[];
};

// Show registered Authorities and Operators only. Advocates (community utility
// services like OAuth2 collectors, shortlinks) are registered too but are not
// the audience this section addresses; persona-non-grata and non-active members
// are also excluded so we never accidentally promote a banned npub.
const VISIBLE_ROLES = new Set([
  'prime_authority',
  'authority',
  'operator',
]);

const ROLE_LABEL: Record<string, string> = {
  prime_authority: 'Prime Authority',
  authority: 'Authority',
  operator: 'Operator',
};

function formatTime(iso: string | null | undefined): string {
  if (!iso) return 'never';
  return (
    new Date(iso).toLocaleString('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    }) + ' UTC'
  );
}

export default function LiveOperators() {
  const visible = members.filter(
    (m) => m.status === 'active' && m.role && VISIBLE_ROLES.has(m.role),
  );

  return (
    <section id="operators" className="border-t border-ink-400/30 bg-ink-800">
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
        <h2 className="text-4xl sm:text-5xl font-light tracking-tight">
          Registered Authorities and Operators
        </h2>
        <p className="mt-4 text-ink-100 max-w-readable">
          Currently registered in the DPYC™ community registry. Click any card
          for the full story: what it does, what it costs, and how to connect.
          Patrons do not register — only Authorities and Operators do.
        </p>
        {collection_url && (
          <a
            href={collection_url}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-md border border-brand-400/60 px-5 py-2.5 font-semibold text-brand-300 transition-colors hover:border-brand-300 hover:text-brand-200"
          >
            Browse the MCP collection <ArrowRight size={16} />
          </a>
        )}

        {visible.length === 0 ? (
          <p className="mt-12 text-ink-200 italic">
            No active members in the registry snapshot. Run{' '}
            <code className="text-brand-300">npm run fetch:members</code> to refresh.
          </p>
        ) : (
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((m, i) => {
              const primary = m.services?.[0];
              const href = primary?.product_url ?? primary?.url;
              const Card = href ? motion.a : motion.div;
              return (
                <Card
                  key={m.npub ?? i}
                  {...(href ? { href, target: '_blank', rel: 'noreferrer' } : {})}
                  initial={false}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-80px' }}
                  transition={{ duration: 0.3, delay: Math.min(i * 0.04, 0.4) }}
                  className={`rounded-lg border border-ink-400/40 bg-ink-700/60 p-5 transition-colors ${
                    href ? 'hover:border-brand-400 hover:bg-ink-600/60' : ''
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 mb-2">
                    <h3 className="font-semibold">{m.display_name ?? 'unnamed'}</h3>
                    {m.role && (
                      <span className="text-xs uppercase tracking-wide text-brand-300">
                        {ROLE_LABEL[m.role] ?? m.role}
                      </span>
                    )}
                  </div>
                  {primary?.description && (
                    <p className="text-sm text-ink-100 leading-relaxed">
                      {primary.description}
                    </p>
                  )}
                  {primary?.product_url && (
                    <p className="mt-3 text-sm font-semibold text-brand-300">
                      Learn more →
                    </p>
                  )}
                </Card>
              );
            })}

            <motion.a
              href="https://github.com/lonniev/tollbooth-sample"
              target="_blank"
              rel="noreferrer"
              initial={false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{
                duration: 0.3,
                delay: Math.min(visible.length * 0.04, 0.4),
              }}
              className="rounded-lg border-2 border-dashed border-brand-400/50 bg-ink-700/30 p-5 transition-colors hover:border-brand-300 hover:bg-ink-600/40 flex flex-col items-center justify-center text-center"
            >
              <Plus className="text-brand-400 mb-2" size={32} />
              <h3 className="font-semibold text-brand-300 mb-1">
                Entrepreneur: Add Yours Here
              </h3>
              <p className="text-sm text-ink-100">
                Register your MCP. Start collecting Lightning fares per tool call.
              </p>
            </motion.a>
          </div>
        )}

        <p className="mt-8 text-xs text-ink-300">
          Registry last updated {formatTime(registry_updated_at)}; site snapshot taken{' '}
          {formatTime(fetched_at)}. Refreshed at every site build. Agent-readable
          listing at{' '}
          <a
            href="/llms.txt"
            className="underline underline-offset-2 hover:text-brand-300"
          >
            /llms.txt
          </a>
          .
        </p>
      </div>
    </section>
  );
}
