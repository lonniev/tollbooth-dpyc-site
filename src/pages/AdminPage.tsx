import { useEffect, useState } from 'react';
import { connectBunker, nip07Extension, nip07Signer } from '@tollbooth-dpyc/web';
import { generateSecretKey } from 'nostr-tools';
import { ALIAS_CACHE_MS, CAUTION_LOCALS, localPart } from '../admin/aliases';
import { ADMIN_SETTINGS, settingByPath } from '../admin/registry';
import { authorizationFromEvent, signBrief } from '../admin/signBrief';
import SiteLink from '../components/SiteLink';

type Alias = {
  local: string;
  destination?: string;
  enabled?: boolean;
  updatedBy?: string;
};
type Directory = { verified: { email: string }[]; pending: { email: string }[] };

type Brief = Awaited<ReturnType<typeof signBrief>>;

async function issueBrief(): Promise<Brief> {
  const issued = await fetch('/api/admin/challenge', { credentials: 'same-origin' });
  const challengeBody = (await issued.json()) as { challenge?: string; error?: string };
  if (!issued.ok || !challengeBody.challenge) throw new Error(challengeBody.error || 'No challenge');
  return signBrief(window.location.origin, challengeBody.challenge);
}

async function submitSigned(brief: Brief, authorization: string): Promise<string> {
  const verified = await fetch(brief.url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { authorization, 'content-type': 'application/json' },
    body: brief.body,
  });
  const result = (await verified.json()) as { npub?: string; error?: string };
  if (!verified.ok || !result.npub) throw new Error(result.error || 'Sign-in refused');
  return result.npub;
}

function eventTemplate(brief: Brief) {
  return {
    kind: 27235,
    created_at: Math.floor(Date.now() / 1000),
    tags: [
      ['u', brief.url],
      ['method', brief.method],
      ['payload', brief.payload],
    ],
    content: '',
  };
}

function MailSetting() {
  const [aliases, setAliases] = useState<Alias[]>([]);
  const [directory, setDirectory] = useState<Directory | null>(null);
  const [directoryError, setDirectoryError] = useState('');
  const [error, setError] = useState('');
  const [local, setLocal] = useState('');
  const [destination, setDestination] = useState('');

  async function reload() {
    const [bookRes, destRes] = await Promise.all([
      fetch('/api/admin/aliases', { credentials: 'same-origin' }),
      fetch('/api/admin/destinations', { credentials: 'same-origin' }),
    ]);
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
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await reload();
      if (cancelled) return;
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
      {error && <p className="text-sm text-brand-300">{error}</p>}
      <ul className="space-y-3">
        {aliases.map((row) => (
          <li key={row.local} className="rounded-lg border border-ink-400/40 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">{localPart(row.local)}@tollbooth-dpyc.com</span>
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

function SignIn({
  notice,
  report,
  finish,
}: {
  notice: string;
  report: (message: string) => void;
  finish: (brief: Brief, authorization: string) => Promise<void>;
}) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [pasted, setPasted] = useState('');
  const [bunkerUrl, setBunkerUrl] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadBrief() {
    setBrief(await issueBrief());
  }

  return (
    <div className="mt-8 space-y-8 text-sm leading-relaxed text-ink-100">
      {notice && (
        <p className="text-brand-300" role="alert">
          {notice}
        </p>
      )}
      <p>
        Sign with the Prime Authority key. This page never asks for that secret. The server accepts only the npub in{' '}
        <span className="font-mono">ADMIN_NPUBS</span>.
      </p>
      {nip07Extension() && (
        <button
          type="button"
          className="rounded-md bg-brand-400 px-4 py-2 font-semibold text-ink-800"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void (async () => {
              try {
                const next = await issueBrief();
                const signer = nip07Signer();
                if (!signer) throw new Error('No Nostr extension');
                const event = await signer.signEvent(eventTemplate(next));
                await finish(next, authorizationFromEvent(event));
              } catch (err) {
                report(err instanceof Error ? err.message : 'Sign-in failed');
              }
            })().finally(() => setBusy(false));
          }}
        >
          Sign with the browser extension
        </button>
      )}
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (bunkerUrl.includes('nsec1')) {
            report('Do not paste a secret key.');
            return;
          }
          setBusy(true);
          void (async () => {
            const next = await issueBrief();
            const signer = await connectBunker(bunkerUrl.trim(), generateSecretKey());
            try {
              const signed = await signer.signEvent(eventTemplate(next));
              await finish(next, authorizationFromEvent(signed));
            } finally {
              await signer.close();
            }
          })()
            .catch((err) => report(err instanceof Error ? err.message : 'Sign-in failed'))
            .finally(() => setBusy(false));
        }}
      >
        <h2 className="text-xl font-light text-ink-50">Bunker</h2>
        <p>A bunker:// link or a NIP-05 name that publishes one. The key stays in the bunker.</p>
        <input
          className="w-full rounded-md border border-ink-400/50 bg-ink-800 px-3 py-2 font-mono"
          value={bunkerUrl}
          placeholder="bunker://…"
          autoComplete="off"
          onChange={(event) => setBunkerUrl(event.target.value)}
        />
        <button type="submit" className="font-semibold text-brand-300" disabled={busy || !bunkerUrl.trim()}>
          Connect and sign
        </button>
      </form>
      <div className="space-y-3">
        <h2 className="text-xl font-light text-ink-50">Sign with nak</h2>
        <p>Run this on the machine that already holds the Prime Authority key. Paste the JSON event it prints. Do not paste the key.</p>
        <button type="button" className="font-semibold text-brand-300" onClick={() => void loadBrief()}>
          {brief ? 'New challenge' : 'Show the command'}
        </button>
        {brief && (
          <>
            <pre className="overflow-x-auto rounded-md border border-ink-400/40 bg-ink-800 p-3 text-xs text-brand-200">{brief.command}</pre>
            <textarea
              className="min-h-28 w-full rounded-md border border-ink-400/50 bg-ink-800 p-3 font-mono text-xs"
              value={pasted}
              placeholder="Paste the signed event"
              onChange={(event) => setPasted(event.target.value)}
            />
            <button
              type="button"
              className="font-semibold text-brand-300"
              disabled={busy || !pasted.trim()}
              onClick={() => {
                if (pasted.includes('nsec1')) {
                  report('Do not paste a secret key.');
                  return;
                }
                if (!brief) return;
                setBusy(true);
                void finish(brief, authorizationFromEvent(JSON.parse(pasted) as unknown)).finally(() => setBusy(false));
              }}
            >
              Submit the signed event
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminPage({ path }: { path: string }) {
  const [npub, setNpub] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  const setting = settingByPath(path);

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

  async function finish(brief: Brief, authorization: string) {
    setNotice('');
    try {
      setNpub(await submitSigned(brief, authorization));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Sign-in failed');
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <p className="text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-brand-300">Admin</p>
      <h1 className="mt-3 text-4xl font-light">Settings</h1>
      {!ready ? (
        <p className="mt-8 text-ink-200">Checking the session…</p>
      ) : npub ? (
        <>
          <p className="mt-4 break-all text-sm text-ink-200">Signed in as {npub}</p>
          <nav className="mt-6 flex flex-wrap gap-4 text-sm font-semibold" aria-label="Settings">
            {ADMIN_SETTINGS.map((item) => (
              <SiteLink key={item.id} href={item.path} className={item.path === path ? 'text-brand-300' : 'text-ink-100'}>
                {item.label}
              </SiteLink>
            ))}
          </nav>
          <div className="mt-8">
            {setting ? (
              <>
                <p className="mb-6 text-ink-200">{setting.summary}</p>
                {PANELS[setting.id]?.() ?? null}
              </>
            ) : (
              <ul className="space-y-3">
                {ADMIN_SETTINGS.map((item) => (
                  <li key={item.id}>
                    <SiteLink href={item.path} className="text-lg text-ink-50 hover:text-brand-300">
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
        <SignIn notice={notice} report={setNotice} finish={finish} />
      )}
    </div>
  );
}
