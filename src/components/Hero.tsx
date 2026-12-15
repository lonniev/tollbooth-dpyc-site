import AppStoreBadge from './AppStoreBadge';
import PricingStudioCarousel from './PricingStudioCarousel';
import SiteLink from './SiteLink';

export default function Hero() {
  return (
    <section id="pricing-studio" className="hero-glow relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:pb-24">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-brand-300 sm:text-sm sm:tracking-[0.18em]">
            Don't Pester Your Customer™
          </p>
          <h1 className="mt-4 text-5xl font-light leading-none tracking-tight sm:text-6xl">Pricing Studio</h1>
          <p className="mt-6 max-w-readable text-lg leading-relaxed text-ink-100">
            A native iPadOS workbench for the prices on your Tollbooth-DPYC™ MCP.
          </p>
          <p className="mt-4 text-2xl font-light leading-snug text-brand-300 sm:text-[1.7rem]">
            <span className="block sm:inline">Optimize your business,</span>{' '}
            <span className="block sm:inline">not your HTTP traffic.</span>
          </p>
          <p className="mt-6 text-[15px] leading-relaxed text-ink-100">
            <span className="block">MCP Monetization for Bitcoin Entrepreneurs.</span>
            <span className="block">Sound-money commerce</span>
            <span className="block">without KYC or KYT.</span>
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <AppStoreBadge />
            <SiteLink href="/pricing-studio" className="text-sm font-semibold text-brand-300 hover:text-brand-200">
              The app, screen by screen
            </SiteLink>
            <a href="#how" className="text-sm font-semibold text-ink-100 hover:text-brand-300">
              The protocol
            </a>
          </div>
        </div>
        <PricingStudioCarousel />
      </div>
    </section>
  );
}
