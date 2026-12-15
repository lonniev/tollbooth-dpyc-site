import { useEffect, useState } from 'react';
import { configureTollbooth } from '@tollbooth-dpyc/web';
import { NpubGate } from '@tollbooth-dpyc/web/react';
import { ALIAS_CACHE_MS, CAUTION_LOCALS, localPart } from '../admin/aliases';
import { openAdminSession } from '../admin/openSession';
import { AUTHORITY_ORIGIN } from '../admin/proof';
import { ADMIN_SETTINGS, adminSettingFor } from '../admin/registry';
import SiteLink from '../components/SiteLink';

// Deliberate, scoped exception. This site has no MCP. configureTollbooth names
// the Tollbooth Authority only so NpubGate can request an npub proof and check
// its status. Not a pattern for other front ends: each talks to its own
// operator. If this site gets an MCP, change operatorUrl and functions/mcp.js.
configureTollbooth({
  slug: 'authority',
  // The stock gate line says "{{appName}} is an operator". The Authority is
  // the operator that issues this proof; the marketing site is not.
  appName: 'Tollbooth Authority',
  mcpUrl: '/mcp',
  operatorUrl: AUTHORITY_ORIGIN,
});

type Alias = {
  local: string;
  destination?: string;
  enabled?: boolean;
  updatedBy?: string;
};
type Directory = { verified: { email: string }[]; pending: { email: string }[] };

function MailSetting() {
  const [aliases, setAliases] = useState<Alias[]>([]);
  const [directory, setDirectory] = useState<Directory | null>(null);
  const [directoryError, setDirectoryError] = useState('');
  const [error, setError] = useState('');
  const [local, setLocal] = useState('');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [bookRes, destRes] = await Promise.all([
          fetch('/api/admin/aliases', { credentials: 'same-origin' }),
          fetch('/api/admin/destinations', { credentials: 'same-origin' }),
        ]);
        if (cancelled) return;
        const book = (await bookRes.json()) as { aliases?: Alias[]; error?: string };
        if (!bookRes.ok) setError(book.error || 'Could not load aliases');
        else setAliases(book.aliases ?? []);
        if (!destRes.ok) {
          const dest = (await destRes.json()) as { error?: string };
          setDirectoryError(dest.error || 'Destination list unavailable');
          setDirectory(null);
        } else {
          setDirectory((await destRes.json()) as Directory);
          setDirectoryError('');
        }
      } catch {
        if (!cancelled) setError('Could not load aliases');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function send(method: string, body: Record<string, unknown>) {
    setError('');
    const response = await fetch('/api/admin/aliases', {
      method,
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const payload = (await response.json()) as { error?: string; aliases?: Alias[] };
    if (!response.ok) {
      setError(payload.error || 'Save failed');
      return;
    }
    setAliases(payload.aliases ?? []);
  }

  function onDisable(row: Alias) {
    const name = localPart(row.local);
    if ((CAUTION_LOCALS as readonly string[]).includes(name)) {
      const ok = window.confirm(
        `${name}@ receives mail other servers expect (abuse reports, authentication, postmaster). Disabling it rejects that mail. Edits take about a minute. Disable it?`,
      );
      if (!ok) return;
    }
    void send('PATCH', { local: row.local, enabled: false });
  }

  if (loading) return <p className="text-ink-200">Loading…</p>;

  return (
    <div className="space-y-8">
      <p className="text-sm leading-relaxed text-ink-200">
        Destinations must already be verified Email Routing addresses. Today only lonniev@gmail.com is verified.
        lonniev+role@gmail.com addresses are pending and cannot be selected. The mail worker caches this list for{' '}
        {ALIAS_CACHE_MS / 1000} seconds, so an edit takes about a minute. A +tag on a local part is stored without the tag.
      </p>
      {directoryError && (
        <p className="rounded-md bg-brand-400 px-4 py-3 text-sm font-semibold text-ink-800" role="alert">
          {directoryError}
        </p>
      )}
      {error && (
        <p className="text-sm text-brand-300" role="alert">
          {error}
        </p>
      )}
      {aliases.length === 0 && !error ? <p className="text-sm text-ink-200">No aliases yet.</p> : null}
      <ul className="space-y-3">
        {aliases.map((row) => (
          <li key={row.local} className="min-w-0 rounded-lg border border-ink-400/40 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="min-w-0 break-all font-semibold">{localPart(row.local)}@tollbooth-dpyc.com</span>
              <span className="text-xs uppercase tracking-wide text-ink-300">{row.enabled === true ? 'enabled' : 'disabled'}</span>
            </div>
            <p className="mt-1 text-sm text-ink-200">{typeof row.destination === 'string' ? row.destination : 'No destination'}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              {row.enabled === true ? (
                <button type="button" className="text-brand-300" onClick={() => onDisable(row)}>
                  Disable
                </button>
              ) : (
                <button type="button" className="text-brand-300" onClick={() => void send('PATCH', { local: row.local, enabled: true })}>
                  Enable
                </button>
              )}
              <button type="button" className="text-ink-300" onClick={() => void send('DELETE', { local: row.local })}>
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      <form
        className="space-y-3 border-t border-ink-400/30 pt-6"
        onSubmit={(event) => {
          event.preventDefault();
          void send('POST', { local, destination }).then(() => {
            setLocal('');
          });
        }}
      >
        <h2 className="text-xl font-light">Add an alias</h2>
        <label className="block text-sm">
          Local part
          <input
            className="mt-1 w-full rounded-md border border-ink-400/50 bg-ink-800 px-3 py-2"
            value={local}
            onChange={(event) => setLocal(event.target.value)}
            autoComplete="off"
          />
        </label>
        <label className="block text-sm">
          Destination
          <select
            className="mt-1 w-full rounded-md border border-ink-400/50 bg-ink-800 px-3 py-2"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
          >
            <option value="">Choose a verified address</option>
            {directory?.verified.map((row) => (
              <option key={row.email} value={row.email}>
                {row.email}
              </option>
            ))}
            {directory?.pending.map((row) => (
              <option key={row.email} value={row.email} disabled>
                {row.email} — pending, not verified
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-md bg-brand-400 px-4 py-2 font-semibold text-ink-800 disabled:opacity-40" disabled={!directory}>
          Add
        </button>
      </form>
    </div>
  );
}

const PANELS: Record<string, typeof MailSetting> = { mail: MailSetting };

function SignIn({ notice, onLogin }: { notice: string; onLogin: () => void }) {
  return (
    <div className="mt-8">
      <NpubGate
        onLogin={onLogin}
        notice={notice}
        termsHref="/legal/terms"
        welcome={
          <p>
            Sign in the same way as the other Tollbooth sites. Enter the admin npub and answer the Secure Courier
            message. Only an npub in <span className="font-mono">ADMIN_NPUBS</span> gets an admin session.
          </p>
        }
      />
    </div>
  );
}

export default function AdminPage({ path }: { path: string }) {
  const [npub, setNpub] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  const setting = adminSettingFor(path);
  const Panel = setting ? PANELS[setting.id] : undefined;

  useEffect(() => {
    const meta = document.querySelector('meta[name="robots"]') ?? document.head.appendChild(document.createElement('meta'));
    meta.setAttribute('name', 'robots');
    meta.setAttribute('content', 'noindex, nofollow');
    document.title = 'Admin — Tollbooth DPYC';
    void fetch('/api/admin/session', { credentials: 'same-origin' })
      .then(async (response) => {
        if (response.ok) setNpub(((await response.json()) as { npub: string }).npub);
      })
      .finally(() => setReady(true));
  }, []);

  function onLogin() {
    setNotice('');
    void openAdminSession()
      .then(setNpub)
      .catch((err: unknown) => setNotice(err instanceof Error ? err.message : 'Sign-in failed'));
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <p className="text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-brand-300">Admin</p>
      <h1 className="mt-3 text-4xl font-light">Settings</h1>
      {!ready ? (
        <p className="mt-8 text-ink-200">Checking the session…</p>
      ) : npub ? (
        <>
          <p className="mt-4 min-w-0 break-all text-sm text-ink-200">Signed in as {npub}</p>
          <nav className="mt-6 flex flex-wrap gap-2" aria-label="Settings">
            {ADMIN_SETTINGS.map((item) => {
              const active = setting?.id === item.id;
              return (
                <SiteLink
                  key={item.id}
                  href={item.path}
                  ariaCurrent={active ? 'page' : undefined}
                  className={
                    active
                      ? 'rounded-md bg-brand-400 px-3 py-2 text-sm font-semibold text-ink-800'
                      : 'rounded-md border border-ink-400/60 px-3 py-2 text-sm font-semibold text-ink-50 underline-offset-2 hover:text-brand-300 hover:underline'
                  }
                >
                  {item.label}
                </SiteLink>
              );
            })}
          </nav>
          <div className="mt-8">
            {setting && Panel ? (
              <>
                <h2 className="text-2xl font-light text-ink-50">{setting.label}</h2>
                <p className="mb-6 mt-2 text-ink-200">{setting.summary}</p>
                <Panel />
              </>
            ) : (
              <ul className="space-y-3">
                {ADMIN_SETTINGS.map((item) => (
                  <li key={item.id}>
                    <SiteLink href={item.path} className="text-lg text-ink-50 underline underline-offset-2 hover:text-brand-300">
                      {item.label}
                    </SiteLink>
                    <p className="text-sm text-ink-200">{item.summary}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            className="mt-10 text-sm text-ink-300"
            onClick={() => {
              void fetch('/api/admin/session', { method: 'DELETE', credentials: 'same-origin' }).then(() => setNpub(null));
            }}
          >
            Sign out
          </button>
        </>
      ) : (
        <SignIn notice={notice} onLogin={onLogin} />
      )}
    </div>
  );
}
