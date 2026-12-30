import 'server-only';

const monthYear = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/* Public repo facts for the project modal. Cached for a day; returns null on any
   failure (rate limit, network) so the UI simply leaves those fields out. */
export async function getRepo(fullName) {
  try {
    const res = await fetch(`https://api.github.com/repos/${fullName}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
      },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const repo = await res.json();
    const license = repo.license?.spdx_id;
    return {
      stars: repo.stargazers_count ?? 0,
      language: repo.language || null,
      license: license && license !== 'NOASSERTION' ? license : null,
      updated: repo.pushed_at ? monthYear.format(new Date(repo.pushed_at)) : null,
    };
  } catch {
    return null;
  }
}

const CALENDAR_QUERY = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`;

async function calendarFromApi(login) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GITHUB_TOKEN}` },
    body: JSON.stringify({ query: CALENDAR_QUERY, variables: { login } }),
    next: { revalidate: 86400 },
  });
  if (!res.ok) return [];
  const { data } = await res.json();
  const weeks = data?.user?.contributionsCollection?.contributionCalendar?.weeks ?? [];
  return weeks.flatMap((week) => week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount })));
}

/* The calendar fragment GitHub's own profile page loads. It needs no token: each day is
   a cell with an id and a date, and a tooltip pointing back at that id with the count. */
async function calendarFromProfile(login) {
  const res = await fetch(`https://github.com/users/${login}/contributions`, { next: { revalidate: 86400 } });
  if (!res.ok) return [];
  const html = await res.text();

  const counts = new Map();
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*([^<]*)/g)) {
    const match = text.match(/^(No|[\d,]+) contributions?\b/);
    if (match) counts.set(id, match[1] === 'No' ? 0 : Number(match[1].replace(/,/g, '')));
  }
  const days = [];
  for (const [cell] of html.matchAll(/<td[^>]*\bdata-date="[^"]*"[^>]*>/g)) {
    const date = cell.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const count = counts.get(cell.match(/\bid="([^"]+)"/)?.[1]);
    if (!date || count === undefined) return [];
    days.push({ date, count });
  }
  return days;
}

/* The past year of contributions as one count per day, oldest first, for the skyline.
   Cached for a day; null when GitHub cannot be read, and the section is left out. */
export async function getContributions(login) {
  let days = [];
  try {
    if (process.env.GITHUB_TOKEN) days = await calendarFromApi(login);
  } catch {}
  try {
    if (days.length === 0) days = await calendarFromProfile(login);
  } catch {}
  if (days.length < 300) return null;

  days.sort((a, b) => a.date.localeCompare(b.date));
  // Every later date is worked out from the first, so a gap would shift the rest.
  const span = (Date.parse(days.at(-1).date) - Date.parse(days[0].date)) / 86400000;
  if (span !== days.length - 1) return null;
  return { start: days[0].date, counts: days.map((day) => day.count) };
}
