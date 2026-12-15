import operatorsData from './operators.json';

export const CAFE = 'https://cafe.tollbooth-dpyc.com';

export type Card = { name: string; summary: string; href: string };

type Service = { name?: string; url?: string; product_url?: string; description?: string };
type Member = {
  role?: string;
  status?: string;
  display_name?: string;
  services?: Service[];
};

const members = (operatorsData as { members: Member[] }).members;

function handleOf(url: string | undefined): string | null {
  const match = url?.match(/\/products\/([^/?#]+)/);
  return match?.[1] ?? null;
}

type Flat = Card & { handle: string; role: string; status: string };

function flatten(): Flat[] {
  const out: Flat[] = [];
  for (const member of members) {
    for (const service of member.services ?? []) {
      const handle = handleOf(service.product_url);
      if (!handle || !service.product_url) continue;
      out.push({
        handle,
        name: member.display_name || service.name || handle,
        summary: SUMMARY[handle] ?? service.description ?? '',
        href: service.product_url,
        role: member.role ?? '',
        status: member.status ?? '',
      });
    }
  }
  return out;
}

/** Registry lines that are only a placeholder, replaced with the café or repo sentence. */
const SUMMARY: Record<string, string> = {
  'taskbooth-mcp':
    'Work posted with a signed rubric, paid in sats after it is graded.',
  'purser-mcp':
    'An organization sponsors its people’s use of Tollbooth operators: funding, budgets, and analytics.',
};

const EXTRAS: Record<string, Card> = {
  commissionmarket: {
    name: 'CommissionMarket',
    summary: 'Commissioned work, paid in sats: a site over the Task Booth operator.',
    href: `${CAFE}/products/commissionmarket`,
  },
  chipin: {
    name: 'ChipIn',
    summary: 'Chores for the household, paid in sats. A web page over the Task Booth operator.',
    href: `${CAFE}/products/chipin`,
  },
};

export const OPERATOR_GROUPS: { title: string; handles: string[] }[] = [
  { title: 'Land', handles: ['good-earth-mcp', 'fielddata-mcp'] },
  { title: 'Markets', handles: ['schwab-mcp', 'chartremotely-mcp', 'optionality-mcp', 'taxsort-mcp'] },
  { title: 'Knowledge', handles: ['personal-brain-mcp', 'cypher-mcp'] },
  { title: 'Publishing', handles: ['excalibur-mcp', 'roastify-mcp'] },
  { title: 'Work', handles: ['taskbooth-mcp', 'purser-mcp', 'commissionmarket', 'chipin'] },
  { title: 'Reference', handles: ['tollbooth-sample'] },
  { title: 'Games', handles: ['beesknees-mcp'] },
];

function cardFrom(handle: string, byHandle: Map<string, Flat>): Card | null {
  const member = byHandle.get(handle);
  if (member && member.status === 'active') {
    return { name: member.name, summary: member.summary, href: member.href };
  }
  return EXTRAS[handle] ?? null;
}

export function operatorSections(): { title: string; cards: Card[] }[] {
  const active = flatten().filter((row) => row.role === 'operator' && row.status === 'active');
  const byHandle = new Map(active.map((row) => [row.handle, row]));
  const used = new Set<string>();
  const sections = OPERATOR_GROUPS.map((group) => {
    const cards: Card[] = [];
    for (const handle of group.handles) {
      const card = cardFrom(handle, byHandle);
      if (!card) continue;
      cards.push(card);
      used.add(handle);
    }
    return { title: group.title, cards };
  }).filter((group) => group.cards.length > 0);
  const rest = active.filter((row) => !used.has(row.handle));
  if (rest.length) {
    sections.push({
      title: 'Also registered',
      cards: rest.map((row) => ({ name: row.name, summary: row.summary, href: row.href })),
    });
  }
  return sections;
}

export function inactiveOperators(): Card[] {
  return flatten()
    .filter((row) => row.role === 'operator' && row.status !== 'active')
    .map((row) => ({ name: row.name, summary: row.summary, href: row.href }));
}

export function authorities(): Card[] {
  return flatten()
    .filter((row) => (row.role === 'authority' || row.role === 'prime_authority') && row.status === 'active')
    .map((row) => ({ name: row.name, summary: row.summary, href: row.href }));
}

export function utilities(): Card[] {
  const oauth = flatten().find((row) => row.handle === 'oauth2-authorization-code-collector');
  const short = flatten().find((row) => row.handle === 'tollbooth-shortlinks');
  return [short, oauth]
    .filter((row): row is Flat => !!row)
    .map((row) => ({ name: row.name, summary: row.summary, href: row.href }));
}
