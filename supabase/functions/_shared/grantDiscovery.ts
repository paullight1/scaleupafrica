/** Fixed public RSS sources; no AI, credentials, headless browser or paid API. */
export interface GrantFeed { name: string; url: string; africaFocused: boolean }
export const GRANT_FEEDS: GrantFeed[] = [
  { name: 'Opportunity Desk', url: 'https://opportunitydesk.org/category/grants/feed/', africaFocused: false },
  { name: 'Opportunity Desk', url: 'https://opportunitydesk.org/category/grants/feed/?paged=2', africaFocused: false },
  { name: 'Opportunity Desk', url: 'https://opportunitydesk.org/category/grants/feed/?paged=3', africaFocused: false },
  { name: 'Opportunities for Africans', url: 'https://www.opportunitiesforafricans.com/feed/', africaFocused: true },
  { name: 'Opportunities for Africans', url: 'https://www.opportunitiesforafricans.com/feed/?paged=2', africaFocused: true },
  { name: 'Opportunities for Africans', url: 'https://www.opportunitiesforafricans.com/feed/?paged=3', africaFocused: true },
  { name: 'Terra Viva Grants', url: 'https://www.terravivagrants.org/feed/', africaFocused: false },
  { name: 'Terra Viva Grants', url: 'https://www.terravivagrants.org/feed/?paged=2', africaFocused: false },
  { name: 'Terra Viva Grants', url: 'https://www.terravivagrants.org/feed/?paged=3', africaFocused: false },
  { name: 'FundsforNGOs', url: 'https://www2.fundsforngos.org/feed/', africaFocused: false },
  { name: 'FundsforNGOs', url: 'https://www2.fundsforngos.org/feed/?paged=2', africaFocused: false },
  { name: 'Adaptation Fund', url: 'https://www.adaptation-fund.org/feed/', africaFocused: false },
  { name: 'IDRC', url: 'https://idrc-crdi.ca/en/rss.xml', africaFocused: false },
  { name: 'FundsforNGOs', url: 'https://www2.fundsforngos.org/feed/?paged=3', africaFocused: false },
  { name: 'FundsforNGOs', url: 'https://www2.fundsforngos.org/feed/?paged=4', africaFocused: false },
  { name: 'Opportunities for Africans', url: 'https://www.opportunitiesforafricans.com/feed/?paged=4', africaFocused: true },
  { name: 'Terra Viva Grants', url: 'https://www.terravivagrants.org/feed/?paged=4', africaFocused: false },
  { name: 'Youth Opportunities Hub', url: 'https://www.youthopportunitieshub.com/feed/', africaFocused: false },
  { name: 'Institute for Humane Studies', url: 'https://theihs.org/feed.xml', africaFocused: false },
  { name: 'Enabel', url: 'https://www.enabel.be/feed/', africaFocused: false },
  { name: 'National Research Foundation South Africa', url: 'https://www.nrf.ac.za/feed/', africaFocused: true },
  { name: 'African Culture Fund', url: 'https://www.africanculturefund.net/en/feed/', africaFocused: true },
];
export const DISCOVERY_IMPORTER = 'free_rss_v1';
const AFRICA = /\b(africa[n]?|nigeria[n]?|kenya[n]?|ghana[ian]*|uganda[n]?|rwanda[n]?|tanzania[n]?|ethiopia[n]?|zambia[n]?|zimbabwe[an]*|senegal[ese]*|cameroon[ian]*|morocco|egypt[ian]*|tunisia[n]?|algeria[n]?|malawi[an]*|mozambique|botswana|namibia[n]?|sierra leone|liberia[n]?|somalia[n]?|sudan[ese]*|sahel|congo|burkina faso|cote d.ivoire|ivory coast|mauritius|mauritania|madagascar|benin|togo|eswatini|lesotho|gambia|guinea|gabon|chad|niger|mali|angola|eritrea|burundi|djibouti|seychelles|comoros|cabo verde|cape verde)\b/i;
const GLOBAL = /\b(worldwide|global|any country|all countries|developing countries|least developed countries)\b/i;
const FUNDING = /\b(grants?|funding|fund|seed capital|prize|awards?|pitch|accelerator|incubat(?:or|ion)|entrepreneur(?:ship)?|startups?|start-ups?|smes?|msmes?)\b/i;
const ROUNDUP = /^(?:(?:top|best)\s+\d+\b|how to\b)|\b(?:list|roundup|collection) of\b/i;
const EXCLUDED = /\b(scholarships?|bursar(?:y|ies)|graduate programme|graduate program|internships?|job vacancy|job vacancies|recruitment|master.s degree|phd scholarship|announcement of (?:the )?winners|results of (?:the )?call)\b/i;
// Broader official feeds also contain funder news and software “applications”.
// Require an invitation to apply, rather than isolated “open”/“applications”.
const APPLICATION_CALL = /\b(call for (?:proposals|applications|concept notes)|invites? (?:proposals|applications)|applications? (?:are |is |now )?open|open worldwide|open to (?:applications|proposals|applicants)|apply (?:now|for)|can apply|funding opportunit(?:y|ies)|application deadline|deadline for (?:applications|proposals|submissions))\b/i;

export interface GrantDiscoveryRow {
  title: string; funder: string; type: string; summary: string; url: string;
  source_url: null; source_name: string; source_fingerprint: string;
  source_retrieved_at: string; source: string; status: 'published'; featured: false;
  verification_status: 'unverified'; application_status: 'unknown'; deadline_status: 'unknown';
  last_verified_at: null; tags: string[]; country_focus: string[];
  details: { discovery_importer: string; publisher: string; published_at: string; feed_url: string; thumbnail_url?: string };
}

/** Only accepts bounded RSS 2.0. Does not expand XML entities or render HTML. */
export function parseGrantFeed(xml: string, source: GrantFeed, now = new Date()): GrantDiscoveryRow[] {
  if (xml.length > 2_000_000 || /<!DOCTYPE|<!ENTITY/i.test(xml) || !/<rss\b/i.test(xml) || !/<channel\b/i.test(xml) || !/<\/rss\s*>/i.test(xml)) {
    throw new Error('invalid_rss');
  }
  const rows: GrantDiscoveryRow[] = [];
  const seen = new Set<string>();
  const origin = new URL(source.url).origin;
  // Advance a single cursor. A regex matching whole items backtracks quadratically
  // when many opening tags have no close tag, even if results are consumed lazily.
  const opening = /<item\b[^>]*>/gi;
  const closing = /<\/item\s*>/gi;
  let examined = 0;
  let match: RegExpExecArray | null;
  while (examined++ < 50 && (match = opening.exec(xml))) {
    const start = opening.lastIndex;
    closing.lastIndex = start;
    const end = closing.exec(xml);
    if (!end) throw new Error('invalid_rss');
    const item = xml.slice(start, end.index);
    if (/<item\b/i.test(item)) throw new Error('invalid_rss');
    opening.lastIndex = closing.lastIndex;
    const title = plainText(field(item, 'title')).slice(0, 200);
    const publishedAt = new Date(plainText(field(item, 'pubDate')));
    const age = now.getTime() - publishedAt.getTime();
    if (!title || !Number.isFinite(age) || age < -3_600_000 || age > 45 * 86_400_000) continue;
    const url = canonicalPublisherUrl(plainText(field(item, 'link')), origin);
    if (!url || seen.has(url)) continue;
    const body = plainText(field(item, 'description') + ' ' + field(item, 'content:encoded'));
    const text = title + ' ' + body;
    if (!FUNDING.test(text) || !APPLICATION_CALL.test(text) || EXCLUDED.test(title) || ROUNDUP.test(title)) continue;
    if (!source.africaFocused && !AFRICA.test(text) && !GLOBAL.test(text)) continue;
    const type = /\baccelerator|incubat(?:or|ion)\b/i.test(title) ? 'accelerator' : /\bprize|awards?|competition|challenge\b/i.test(title) ? 'competition' : /\bgrants?|funding|fund|seed capital\b/i.test(title) ? 'grant' : 'other';
    const thumbnail = publisherThumbnail(item, origin);
    seen.add(url);
    rows.push({
      title, funder: `See ${source.name} listing`, type,
      summary: `Funding discovery from ${source.name}. Check the source for the funder, eligible countries, deadline and application requirements. Availability has not yet been independently verified.`,
      url, source_url: null, source_name: source.name, source_fingerprint: `${DISCOVERY_IMPORTER}:${url}`,
      source_retrieved_at: now.toISOString(), source: 'manual', status: 'published', featured: false,
      verification_status: 'unverified', application_status: 'unknown', deadline_status: 'unknown', last_verified_at: null,
      tags: ['funding', type, 'discovery'], country_focus: [],
      details: { discovery_importer: DISCOVERY_IMPORTER, publisher: source.name, published_at: publishedAt.toISOString(), feed_url: source.url, ...(thumbnail ? { thumbnail_url: thumbnail } : {}) },
    });
  }
  return rows;
}

/** Use only media supplied by the publisher, on the same HTTPS origin as its RSS feed. */
function publisherThumbnail(item: string, origin: string): string | null {
  for (const tag of item.match(/<(?:media:thumbnail|media:content|enclosure|img)\b[^>]{0,4000}>/gi) ?? []) {
    const raw = /\s(?:url|src)=["']([^"']{1,2048})["']/i.exec(tag)?.[1];
    if (!raw) continue;
    try {
      const url = new URL(raw.replace(/&amp;/g, '&'), origin);
      if (url.origin === origin && url.protocol === 'https:' && !url.username && !url.password
        && /\.(?:png|jpeg|jpg|webp|avif)$/i.test(url.pathname)) return url.href;
    } catch { /* Ignore malformed media and try the next candidate. */ }
  }
  return null;
}

function field(item: string, tag: string): string {
  return item.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}\\s*>`, 'i'))?.[1] ?? '';
}
function plainText(value: string): string {
  const text = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (full, entity: string) => {
      if (entity.startsWith('#')) {
        const n = entity.toLowerCase().startsWith('#x') ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
      }
      return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' } as Record<string, string>)[entity.toLowerCase()] ?? full;
    });
  return text.replace(/\s+/g, ' ').trim();
}
function canonicalPublisherUrl(raw: string, origin: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.origin !== origin || url.username || url.password || url.pathname === '/') return null;
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (/^utm_|^(fbclid|gclid|mc_cid|mc_eid)$/i.test(key)) url.searchParams.delete(key);
    }
    return url.href;
  } catch { return null; }
}
