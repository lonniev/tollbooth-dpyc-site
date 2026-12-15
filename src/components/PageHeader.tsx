import type { ReactNode } from 'react';
import { MAIL } from '../site';

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-brand-300">{children}</p>;
}

export function PageHeader({ kicker, title, lede }: { kicker: string; title: string; lede: string }) {
  return (
    <header className="border-b border-ink-400/30">
      <div className="mx-auto max-w-6xl px-6 pb-12 pt-14 sm:pt-16">
        <Kicker>{kicker}</Kicker>
        <h1 className="mt-4 max-w-[18ch] text-4xl font-light leading-[1.08] tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-5 max-w-readable text-lg leading-relaxed text-ink-100">{lede}</p>
      </div>
    </header>
  );
}

export function DraftBanner() {
  return (
    <p className="bg-brand-400 px-4 py-3 text-sm font-semibold leading-snug text-ink-800" role="note">
      DRAFT — pending owner review. This is a starting text, not a policy the company has adopted.
    </p>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-3xl space-y-4 px-6 py-12 leading-relaxed text-ink-100">{children}</div>;
}

export function MailLink({ id }: { id: keyof typeof MAIL }) {
  const address = MAIL[id];
  return (
    <a className="text-brand-300 underline decoration-brand-400/50 underline-offset-4 hover:text-brand-200" href={`mailto:${address}`}>
      {address}
    </a>
  );
}

export const h2 = 'mt-10 text-xl font-semibold text-ink-50';
