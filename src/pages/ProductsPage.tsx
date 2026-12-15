import { authorities, inactiveOperators, operatorSections, utilities } from '../data/catalog';
import { PageHeader } from '../components/PageHeader';

function Cards({ items }: { items: { name: string; summary: string; href: string }[] }) {
  return (
    <ul className="mt-6 grid gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.href}>
          <a
            href={item.href}
            className="block h-full rounded-lg border border-ink-400/40 bg-ink-800/40 p-5 hover:border-brand-400"
          >
            <span className="font-semibold text-ink-50">{item.name}</span>
            <span className="mt-2 block text-sm leading-relaxed text-ink-100">{item.summary}</span>
            <span className="mt-3 block text-xs font-semibold uppercase tracking-[0.14em] text-brand-300">On the café</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function ProductsPage() {
  const inactive = inactiveOperators();
  return (
    <>
      <PageHeader
        kicker="The fleet"
        title="Products"
        lede="The wheel, the browser kit, the authorities, and the operators. Each card opens its page on the café."
      />
      <div className="mx-auto max-w-6xl space-y-14 px-6 py-14">
        <section>
          <h2 className="text-2xl font-light">tollbooth-dpyc</h2>
          <p className="mt-3 max-w-readable text-ink-100">
            Monetize a service you already know how to build. Install the wheel, decorate one async function, and the
            identity, the ledger, the pricing, and the Lightning settlement sit underneath.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-md border border-ink-400/40 bg-ink-800 px-4 py-3 text-sm text-brand-200">
            pip install tollbooth-dpyc
          </pre>
          <p className="mt-3 text-sm">
            <a className="text-brand-300 underline underline-offset-4" href="https://cafe.tollbooth-dpyc.com/products/tollbooth-dpyc">
              On the café
            </a>
            <span className="text-ink-300"> · </span>
            <a className="text-brand-300 underline underline-offset-4" href="https://pypi.org/project/tollbooth-dpyc/">
              PyPI
            </a>
            <span className="text-ink-300"> · </span>
            <a className="text-brand-300 underline underline-offset-4" href="https://github.com/lonniev/tollbooth-dpyc">
              GitHub
            </a>
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-light">@tollbooth-dpyc/web</h2>
          <p className="mt-3 max-w-readable text-ink-100">
            Ship a front end on the day you ship the service. Sign-in, the wallet, the account page, and the client that
            talks to your MCP arrive working. You write the part that makes the site yours.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-md border border-ink-400/40 bg-ink-800 px-4 py-3 text-sm text-brand-200">
            npm i @tollbooth-dpyc/web
          </pre>
          <p className="mt-3 text-sm">
            <a className="text-brand-300 underline underline-offset-4" href="https://cafe.tollbooth-dpyc.com/products/tollbooth-web">
              On the café
            </a>
            <span className="text-ink-300"> · </span>
            <a className="text-brand-300 underline underline-offset-4" href="https://github.com/lonniev/tollbooth-web">
              GitHub
            </a>
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-light">Authority and the Oracle</h2>
          <p className="mt-3 max-w-readable text-sm text-ink-200">
            Authorities certify operators and collect a certification fee. The Oracle answers membership questions for free.
          </p>
          <Cards items={authorities()} />
        </section>

        <section>
          <h2 className="text-2xl font-light">Secure Courier</h2>
          <p className="mt-3 max-w-readable text-ink-100">
            A service asks you to prove you own an npub, or to send it a credential, over a sealed Nostr message. The
            browser client is at courier.tollbooth-dpyc.com.
          </p>
          <p className="mt-3 text-sm">
            <a className="text-brand-300 underline underline-offset-4" href="https://cafe.tollbooth-dpyc.com/products/secure-courier">
              On the café
            </a>
            <span className="text-ink-300"> · </span>
            <a className="text-brand-300 underline underline-offset-4" href="https://courier.tollbooth-dpyc.com">
              Open Courier
            </a>
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-light">Utilities</h2>
          <p className="mt-3 max-w-readable text-sm text-ink-200">
            Shared community services. They are Advocates in the registry, not metered operators.
          </p>
          <Cards items={utilities()} />
        </section>

        {operatorSections().map((group) => (
          <section key={group.title}>
            <h2 className="text-2xl font-light">{group.title}</h2>
            <Cards items={group.cards} />
          </section>
        ))}

        {inactive.length > 0 && (
          <section>
            <h2 className="text-2xl font-light">Inactive in the registry</h2>
            <p className="mt-3 max-w-readable text-sm text-ink-200">
              Still listed on the café, and not shown above because the registry snapshot marks them inactive.
            </p>
            <Cards items={inactive} />
          </section>
        )}
      </div>
    </>
  );
}
