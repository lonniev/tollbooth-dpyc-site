import { MailLink, PageHeader } from '../components/PageHeader';

const articles = [
  {
    title: 'I. Sound Money or No Deal',
    body: 'We transact in Bitcoin. Not tokens of convenience. Not stablecoins pegged to currencies that lose purchasing power by design. Twenty-one million. Fixed supply. Every satoshi in this system was earned, not conjured.',
  },
  {
    title: 'II. Don’t Pester Your Customer',
    body: 'When a customer pays for a service, the transaction is complete. You do not ask for their name. You do not demand their papers. Sell true value in exchange for true sound currency. The customer funded their balance. The service is theirs. Get out of the way.',
  },
  {
    title: 'III. Profit Is the Signal',
    body: 'Profit is the market’s verdict that you created more value than you consumed. Every successful transaction is proof that someone received something worth more to them than the sats they spent.',
  },
  {
    title: 'IV. We Savor Wealth',
    body: 'Wealth is the accumulated proof of value delivered. We do not apologize for it. Wealth flows to those who offer maximal value. The wealthy got wealthy by serving others.',
  },
  {
    title: 'V. Privacy Is a Moral Obligation',
    body: 'A transaction is between buyer and seller. We do not collect personally identifiable information. We do not store it. We do not sell it. Knowing your customer’s identity is not your business. Delivering value is.',
  },
  {
    title: 'VI. Prices Carry Information',
    body: 'Every price in a free market is a signal about scarcity, demand, preference, and opportunity cost. We trust markets, not committees. We let the entrepreneur discover value and the market reveal it.',
  },
  {
    title: 'VII. Proof of Work, Not Proof of Authority',
    body: 'Membership is earned, not granted by credential. Your keys, your identity. Your service, your reputation. No permission required to build. The separation of money and state is a prerequisite.',
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        kicker="The company"
        title="Don’t Pester Your Customer"
        lede="A voluntary social contract for API monetization. Bitcoin Lightning, a Nostr key, and a tollbooth that stays out of the way."
      />
      <article className="mx-auto max-w-3xl space-y-4 px-6 py-12 leading-relaxed text-ink-100">
        <h2 className="text-2xl font-light text-ink-50">Milo and the turnpike</h2>
        <p>
          The metaphors are drawn with admiration from <em>The Phantom Tollbooth</em> by Norton Juster, illustrated by
          Jules Feiffer (1961). Milo, Tock, the Tollbooth, Dictionopolis, and Digitopolis are creations of Mr. Juster’s
          imagination. We built the payment infrastructure.
        </p>
        <p>
          Thousands of developers are building MCP servers. Each one is a city on the map. The turnpike between them had
          no toll collectors and no sustainable economics. Pay-per-request Lightning stops the car at every intersection
          to fumble for exact change.
        </p>
        <p>
          Milo drives up to the tollbooth once, buys a roll of tokens with a single Lightning invoice, and drives. No
          stops. No negotiations. No per-request friction. The tokens quietly decrement. When the roll runs low, he buys
          another.
        </p>
        <p>
          <a
            className="text-brand-300 underline underline-offset-4"
            href="https://cafe.tollbooth-dpyc.com/blogs/our-value/the-phantom-tollbooth-on-the-lightning-turnpike"
          >
            The longer essay
          </a>
        </p>

        <h2 className="pt-6 text-2xl font-light text-ink-50">The creed</h2>
        <p>Seven articles. They are the load-bearing walls of the social contract, not guidelines.</p>
        {articles.map((article) => (
          <section key={article.title}>
            <h3 className="mt-6 font-semibold text-brand-300">{article.title}</h3>
            <p className="mt-2">{article.body}</p>
          </section>
        ))}
        <p>
          Violate the creed, and the chain routes around you. Deliver value, and the chain rewards you.{' '}
          <a className="text-brand-300 underline underline-offset-4" href="https://github.com/lonniev/dpyc-community/blob/main/CREED.md">
            The creed, in full
          </a>
          . The shop carries the mark, the books, and the coffee:{' '}
          <a className="text-brand-300 underline underline-offset-4" href="https://cafe.tollbooth-dpyc.com">
            café
          </a>
          .
        </p>

        <h2 className="pt-6 text-2xl font-light text-ink-50">Founder</h2>
        <p>
          Lonnie VanZandt is an enterprise architect, systems engineer, and software engineer with thirty-eight years
          in mission-critical software, enterprise architecture, and model-based systems engineering across defense,
          telecommunications, aerospace, and commercial programs. In 2026 he founded the DPYC™ (Don’t Pester Your
          Customer™) network — a decentralized API monetization economy grounded in Bitcoin Lightning, Nostr-native
          identity, Austrian sound-money economics, and the Model Context Protocol — and serves as its Prime Authority.
          He is the principal author of the Tollbooth DPYC™ protocol and of the open-source MCP servers that implement
          it. He holds the trademarks DPYC™, Tollbooth DPYC™, and Don’t Pester Your Customer™.
        </p>
        <p>
          He works from Panton, Vermont. Education: M.S. and B.S. in Computer Engineering, University of Illinois at
          Urbana-Champaign.
        </p>
        <p className="text-sm">
          <a className="text-brand-300 underline underline-offset-4" href="https://github.com/lonniev/dpyc-community/blob/main/docs/founder/LonnieVanZandt_2026.md">
            Curriculum vitae
          </a>
          <span className="text-ink-300"> · </span>
          <a className="text-brand-300 underline underline-offset-4" href="https://www.linkedin.com/in/lonnievanzandt">
            LinkedIn
          </a>
          <span className="text-ink-300"> · </span>
          <a className="text-brand-300 underline underline-offset-4" href="https://github.com/lonniev">
            GitHub
          </a>
          <span className="text-ink-300"> · </span>
          Press: <MailLink id="press" />
        </p>

        <h2 className="pt-6 text-2xl font-light text-ink-50">Governance</h2>
        <p>
          The Prime Authority is the root of the certification chain. The current Prime Authority is Lonnie VanZandt
          (<span className="break-all font-mono text-xs">npub1l94pd4qu4eszrl6ek032ftcnsu3tt9a7xvq2zp7eaxeklp6mrpzssmq8pf</span>
          ). Authorities buy cert-sats from upstream and certify operators. Operators run metered MCP services. Citizens
          prove a Nostr key and hold no tollbooth of their own.
        </p>
        <p>
          A citizen joins by signing a nonce the Oracle issues. An operator asks an Authority to adopt it. A ban starts
          as a GitHub issue, waits 72 hours, and lands as a pull request if the authorities agree. The registry is the
          git history of <span className="font-mono text-sm">members/</span>.
        </p>
        <p>
          <a className="text-brand-300 underline underline-offset-4" href="https://github.com/lonniev/dpyc-community/blob/main/GOVERNANCE.md">
            Governance, in full
          </a>
        </p>
      </article>
    </>
  );
}
