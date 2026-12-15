import AppStoreBadge from '../components/AppStoreBadge';
import { PageHeader } from '../components/PageHeader';
import PricingStudioCarousel from '../components/PricingStudioCarousel';
import screens from '../data/pricing-studio-screens.json';

const points = [
  'Live pricing editor with a diff against the server before you deploy',
  'Constraint pipeline — surge, happy hour, supply caps',
  'Six-phase campaign interview with a Claude assistant',
  'A second-opinion review from Grok before you deploy',
  'Nostr messages for credentials and Authority claims',
];

export default function PricingStudioPage() {
  return (
    <>
      <PageHeader
        kicker="The app"
        title="Pricing Studio"
        lede="Your prices live in your MCP, so you can change them on a Tuesday afternoon. The iPad app loads an operator’s model, edits it tool by tool, and diffs the whole thing before you push."
      />
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <ul className="space-y-3 text-ink-100">
            {points.map((point) => (
              <li key={point} className="border-l-2 border-brand-400/70 pl-4">
                {point}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <AppStoreBadge />
          </div>
          <p className="mt-6 text-sm leading-relaxed text-ink-200">
            Screens captured {screens.captured}. Build noted in the manifest: {screens.build}.
          </p>
          <p className="mt-4 text-sm">
            <a className="text-brand-300 underline underline-offset-4" href="/pricing-studio/privacy">
              Privacy policy
            </a>
            <span className="text-ink-300"> · </span>
            <a className="text-brand-300 underline underline-offset-4" href="/pricing-studio/support">
              Support
            </a>
            <span className="text-ink-300"> · </span>
            <a className="text-brand-300 underline underline-offset-4" href="https://cafe.tollbooth-dpyc.com/products/pricing-studio">
              On the café
            </a>
          </p>
        </div>
        <PricingStudioCarousel />
      </div>
      <div className="mx-auto max-w-6xl px-6 pb-16">
        <h2 className="text-2xl font-light">On the screens</h2>
        <ul className="mt-6 space-y-4">
          {screens.screens.map((screen) => (
            <li key={screen.src} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
              <img src={screen.src} alt="" className="aspect-[4/3] w-full rounded-md object-cover" />
              <p className="text-sm leading-relaxed text-ink-100">{screen.caption}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
