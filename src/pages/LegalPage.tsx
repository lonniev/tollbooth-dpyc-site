import type { ReactNode } from 'react';
import { DraftBanner, MailLink, PageHeader, Prose } from '../components/PageHeader';
import SiteLink from '../components/SiteLink';
import type { LegalId } from '../site';

const pages: { id: Exclude<LegalId, 'index'>; href: string; label: string; note: string }[] = [
  { id: 'terms', href: '/legal/terms', label: 'Terms of use', note: 'Draft' },
  { id: 'privacy', href: '/legal/privacy', label: 'Privacy', note: 'Draft, from the Pricing Studio policy' },
  { id: 'acceptable-use', href: '/legal/acceptable-use', label: 'Acceptable use', note: 'Draft' },
  { id: 'trademarks', href: '/legal/trademarks', label: 'Trademarks', note: 'DPYC™, Tollbooth DPYC™, Don’t Pester Your Customer™' },
  { id: 'apache', href: '/legal/apache', label: 'Apache-2.0 notice', note: 'Copyright 2026 Lonnie VanZandt' },
  { id: 'patent', href: '/legal/patent', label: 'Patent pending', note: 'U.S. Provisional App. No. 64/045,999' },
];

function Shell({ title, lede, draft, children }: { title: string; lede: string; draft?: boolean; children: ReactNode }) {
  return (
    <>
      <PageHeader kicker="Notices" title={title} lede={lede} />
      {draft && <DraftBanner />}
      <Prose>
        {children}
        <p className="pt-6 text-sm">
          <SiteLink href="/legal" className="text-brand-300 underline underline-offset-4">
            All notices
          </SiteLink>
        </p>
      </Prose>
    </>
  );
}

export default function LegalPage({ id }: { id: LegalId }) {
  if (id === 'index') {
    return (
      <>
        <PageHeader
          kicker="Notices"
          title="Legal"
          lede="Draft terms, the Pricing Studio privacy text carried onto the company site, trademarks, the Apache-2.0 notice, and the patent."
        />
        <ul className="mx-auto max-w-3xl space-y-4 px-6 py-12">
          {pages.map((page) => (
            <li key={page.href} className="border-b border-ink-400/30 pb-4">
              <SiteLink href={page.href} className="text-lg text-ink-50 hover:text-brand-300">
                {page.label}
              </SiteLink>
              <p className="mt-1 text-sm text-ink-200">{page.note}</p>
            </li>
          ))}
        </ul>
      </>
    );
  }
  if (id === 'terms') {
    return (
      <Shell title="Terms of use" lede="A draft for the owner to adopt or replace. It is not in force." draft>
        <p>Drafted December 2026. Questions: <MailLink id="legal" />.</p>
        <h2 className="text-xl font-semibold text-ink-50">This website</h2>
        <p>
          tollbooth-dpyc.com publishes information about Tollbooth DPYC™, Pricing Studio, and the related open-source
          projects. Reading it does not open an account or a client relationship.
        </p>
        <h2 className="text-xl font-semibold text-ink-50">The software</h2>
        <p>
          The tollbooth-dpyc SDK is offered under the Apache License, Version 2.0. That license, not this draft, is the
          license for the code. Copyright 2026 Lonnie VanZandt.
        </p>
        <h2 className="text-xl font-semibold text-ink-50">The café</h2>
        <p>
          Goods and advisory sessions are sold on cafe.tollbooth-dpyc.com. Paying there is a purchase from that store.
          A session listed there is thirty minutes at $100 or sixty minutes at $200. These draft terms are not the
          store’s checkout contract. The café describes the sessions as an opinion shop: no statement of work and no
          engagement to sign.
        </p>
        <h2 className="text-xl font-semibold text-ink-50">Forum</h2>
        <p>
          This draft does not choose a court. The founder is in Panton, Vermont. That choice is left for the owner’s
          review.
        </p>
      </Shell>
    );
  }
  if (id === 'privacy') {
    return (
      <Shell
        title="Privacy"
        lede="Starts from the Pricing Studio policy published for the App Store. This company-site page is still a draft."
        draft
      >
        <p>
          The app’s policy, effective 3 July 2026, remains at{' '}
          <a className="text-brand-300 underline underline-offset-4" href="/pricing-studio/privacy">
            /pricing-studio/privacy
          </a>
          . The paragraphs below follow it. This page does not replace that policy until the owner says so. Questions:{' '}
          <MailLink id="privacy" />. The App Store policy still lists lonniev@gmail.com.
        </p>
        <h2 className="text-xl font-semibold text-ink-50">Identity and keys</h2>
        <p>
          Your identity in Pricing Studio is a Nostr keypair. The secret key is generated and held in the device
          Keychain and is not transmitted to us. The public key is a public identifier shared with the services and
          relays you choose.
        </p>
        <h2 className="text-xl font-semibold text-ink-50">No traditional accounts</h2>
        <p>The app does not require a name, email address, password, or phone number. There is no developer-operated login.</p>
        <h2 className="text-xl font-semibold text-ink-50">Connections, payments, credentials</h2>
        <p>
          The app connects, at your direction, to the MCP services you choose, to Nostr relays, and to Lightning
          payment processors. It does not custody funds or store payment-card data. Credentials you supply stay in the
          Keychain and, when shared, travel by Secure Courier. They are not sent to us.
        </p>
        <h2 className="text-xl font-semibold text-ink-50">Assistant, advertising, children</h2>
        <p>
          If you use the in-app assistant, the text you submit goes to the provider you configure. The app contains no
          third-party advertising or analytics SDK and does not use the advertising identifier. It is not directed to
          children under 13. App data stays on the device and leaves when you delete the app.
        </p>
        <h2 className="text-xl font-semibold text-ink-50">This website</h2>
        <p>
          tollbooth-dpyc.com is a static site on Cloudflare Pages. The pages in this repository do not include a
          third-party analytics or advertising script and do not open an account. Role addresses such as privacy@ are
          mailboxes, not a signup form.
        </p>
      </Shell>
    );
  }
  if (id === 'acceptable-use') {
    return (
      <Shell title="Acceptable use" lede="A draft. The social contract already has its own ban grounds." draft>
        <p>Questions and reports: <MailLink id="security" /> and <MailLink id="legal" />.</p>
        <p>Do not use the marks to imply endorsement of something outside the ecosystem, or to register a confusing name.</p>
        <p>
          An operator in the social contract does not collect customer personally identifiable information, does not
          take payment without Authority certification, and does not pretend to an upstream Authority it does not have.
          Those are the ban grounds in the governance document.
        </p>
        <p>Do not send someone else’s secrets through Secure Courier.</p>
      </Shell>
    );
  }
  if (id === 'trademarks') {
    return (
      <Shell title="Trademarks" lede="Common-law marks of Lonnie VanZandt. Use ™. The ® symbol is not claimed.">
        <ul className="list-disc space-y-2 pl-5">
          <li>DPYC™ — the social contract and the ecosystem</li>
          <li>Tollbooth DPYC™ — the API monetization middleware and protocol</li>
          <li>Don’t Pester Your Customer™ — the design philosophy and tagline</li>
        </ul>
        <p>You may use them to refer to the project accurately, to indicate compatibility, and in writing about it.</p>
        <p>You may not use them to imply endorsement, to mint a confusingly similar mark, or to register a name that suggests an official affiliation.</p>
        <p>First public use of each mark: 17 February 2026. DPYC in the dpyc-community repository. Tollbooth DPYC on the PyPI package. Don’t Pester Your Customer in the community README.</p>
        <p>
          Inquiries: <MailLink id="legal" />, Panton, Vermont.
        </p>
      </Shell>
    );
  }
  if (id === 'apache') {
    return (
      <Shell title="Apache-2.0 notice" lede="The SDK and the projects that say so are Apache-2.0.">
        <p>Copyright 2026 Lonnie VanZandt</p>
        <p>
          Licensed under the Apache License, Version 2.0. You may obtain a copy of the License at
          apache.org/licenses/LICENSE-2.0.
        </p>
        <p>
          <a className="text-brand-300 underline underline-offset-4" href="https://github.com/lonniev/tollbooth-dpyc/blob/main/LICENSE">
            LICENSE in the SDK repository
          </a>
        </p>
      </Shell>
    );
  }
  return (
    <Shell title="Patent pending" lede="U.S. Provisional Application No. 64/045,999.">
      <p>Patent Pending, U.S. Provisional App. No. 64/045,999.</p>
      <p>
        <a className="text-brand-300 underline underline-offset-4" href="https://patentcenter.uspto.gov/applications/64045999">
          Patent Center
        </a>
        <span className="text-ink-300"> · </span>
        <a className="text-brand-300 underline underline-offset-4" href="https://github.com/lonniev/dpyc-community/tree/main/docs/patent">
          Filing notes in dpyc-community
        </a>
      </p>
    </Shell>
  );
}
