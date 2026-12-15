import { CAL_URL } from '../site';
import { MailLink, PageHeader } from '../components/PageHeader';

const sessions = [
  ['Practical Claude', 'practical-claude-advisory-session'],
  ['Graph Query', 'graph-query-advisory-session'],
  ['MCP Monetization', 'mcp-monetization-advisory-session'],
  ['Usage-Based Monetization', 'usage-based-monetization-advisory-session'],
  ['Shopify Store', 'shopify-store-advisory-session'],
  ['BTCPay Server', 'btcpay-server-advisory-session'],
  ['Tech Value Proposition', 'tech-value-proposition-advisory-session'],
  ['AWS Cloud', 'aws-cloud-advisory-session'],
  ['Linux DevOps', 'linux-devops-advisory-session'],
  ['MBSE', 'mbse-advisory-session'],
] as const;

export default function SalesPage() {
  return (
    <>
      <PageHeader
        kicker="Talk"
        title="Sales"
        lede="An opinion shop, a path onto the network, and a calendar. No statement of work on the sessions."
      />
      <div className="mx-auto max-w-3xl space-y-10 px-6 py-12 text-ink-100">
        <section>
          <h2 className="text-2xl font-light text-ink-50">Advisory sessions</h2>
          <p className="mt-3 leading-relaxed">
            Thirty minutes at $100, or a full hour at $200. You bring one real question. Payment settles in Bitcoin
            over Lightning on the café. The cart takes you to the calendar.
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            {sessions.map(([label, handle]) => (
              <li key={handle}>
                <a className="text-brand-300 underline underline-offset-4" href={`https://cafe.tollbooth-dpyc.com/products/${handle}`}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm">
            <a className="text-brand-300 underline underline-offset-4" href="https://cafe.tollbooth-dpyc.com/collections/advice">
              All sessions on the café
            </a>
          </p>
        </section>
        <section>
          <h2 className="text-2xl font-light text-ink-50">Operator onboarding</h2>
          <p className="mt-3 leading-relaxed">
            Generate a Nostr key, find a sponsoring Authority, clone tollbooth-sample, and ask that Authority to adopt
            the service. The playbook is the sample repository. The steps also sit on the home page.
          </p>
          <p className="mt-3 text-sm">
            <a className="text-brand-300 underline underline-offset-4" href="/#getting-started">
              Getting started
            </a>
            <span className="text-ink-300"> · </span>
            <a className="text-brand-300 underline underline-offset-4" href="https://github.com/lonniev/tollbooth-sample">
              tollbooth-sample
            </a>
            <span className="text-ink-300"> · </span>
            <a className="text-brand-300 underline underline-offset-4" href="https://cafe.tollbooth-dpyc.com/products/dpyc-oracle">
              The Oracle
            </a>
          </p>
        </section>
        <section>
          <h2 className="text-2xl font-light text-ink-50">Partnerships and a first conversation</h2>
          <ul className="mt-3 space-y-2 leading-relaxed">
            <li>
              Partnerships: <MailLink id="partners" />
            </li>
            <li>
              Sales: <MailLink id="sales" />
            </li>
            <li>
              Press: <MailLink id="press" />
            </li>
          </ul>
          <p className="mt-3 leading-relaxed">For a half hour to get acquainted, use the calendar.</p>
          <p className="mt-4">
            <a className="inline-flex rounded-md bg-brand-400 px-5 py-3 font-semibold text-ink-800" href={CAL_URL}>
              Get to know
            </a>
          </p>
        </section>
      </div>
    </>
  );
}
