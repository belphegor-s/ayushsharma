/* Which season or festival the site is dressed for, worked out for any year.

   Dates that move are calculated, never listed, so this does not run out: Lunar New Year
   comes from the Chinese calendar built into Intl, and Diwali from the new moon. The server
   turns it all into a short schedule, and the browser only has to look up today. */

const DAY = 86400000;

export const SEASONS = ['winter', 'christmas', 'new-year', 'lunar-new-year', 'halloween', 'diwali'];

/* Days each festival is shown for, before and after its main day. */
const SPANS = {
  christmas: [5, 1],
  'new-year': [1, 1],
  'lunar-new-year': [1, 2],
  halloween: [2, 0],
  diwali: [2, 1],
};

const chinese = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });

function isLunarNewYear(time) {
  const parts = chinese.formatToParts(time);
  const read = (type) => parts.find((part) => part.type === type)?.value;
  return read('month') === '1' && read('day') === '1';
}

/* The moment of the k-th new moon since January 2000, good to a few minutes
   (Meeus, Astronomical Algorithms, chapter 49, largest terms). */
function newMoon(k) {
  const T = k / 1236.85;
  const rad = (degrees) => (degrees * Math.PI) / 180;
  const sun = rad(2.5534 + 29.1053567 * k);
  const moon = rad(201.5643 + 385.81693528 * k + 0.0107582 * T * T);
  const node = rad(160.7108 + 390.67050284 * k - 0.0016118 * T * T);
  const E = 1 - 0.002516 * T;
  const julian =
    2451550.09766 +
    29.530588861 * k +
    0.00015437 * T * T -
    0.4072 * Math.sin(moon) +
    0.17241 * E * Math.sin(sun) +
    0.01608 * Math.sin(2 * moon) +
    0.01039 * Math.sin(2 * node) +
    0.00739 * E * Math.sin(moon - sun) -
    0.00514 * E * Math.sin(moon + sun) +
    0.00208 * E * E * Math.sin(2 * sun);
  return (julian - 2440587.5) * DAY;
}

/* Diwali is the evening of the new moon that falls between mid October and mid November.
   An evening in India is about 13:00 UTC, so a new moon earlier in the day than that
   belongs to the evening before. */
export function diwali(year) {
  const from = Date.UTC(year, 9, 17);
  let k = Math.floor((year + 0.78 - 2000) * 12.3685) - 1;
  while (newMoon(k) < from) k++;
  return Math.floor((newMoon(k) - 13 * 3600000) / DAY) * DAY;
}

function festivals(from, to) {
  const found = [];
  for (let year = new Date(from).getUTCFullYear(); year <= new Date(to).getUTCFullYear(); year++) {
    found.push(['new-year', Date.UTC(year, 0, 1)], ['diwali', diwali(year)], ['halloween', Date.UTC(year, 9, 31)], ['christmas', Date.UTC(year, 11, 25)]);
  }
  for (let day = from; day <= to; day += DAY) {
    if (isLunarNewYear(day)) found.push(['lunar-new-year', day]);
  }
  return found;
}

const isWinter = (day) => [11, 0, 1].includes(new Date(day).getUTCMonth());

/* The days on which the look changes, as [20261231, 'new-year'] pairs in order; an empty
   name means nothing special. When festivals overlap, the one whose day is closer wins. */
export function seasonSchedule(now = Date.now(), days = 400) {
  const today = Math.floor(now / DAY) * DAY;
  const from = today - 2 * DAY;
  const to = today + days * DAY;
  const list = festivals(from - 7 * DAY, to + 7 * DAY);

  const schedule = [];
  for (let day = from; day <= to; day += DAY) {
    const on = list
      .filter(([name, main]) => day >= main - SPANS[name][0] * DAY && day <= main + SPANS[name][1] * DAY)
      .sort((a, b) => Math.abs(day - a[1]) - Math.abs(day - b[1]))[0];
    const name = on ? on[0] : isWinter(day) ? 'winter' : '';
    if (schedule.at(-1)?.[1] === name) continue;
    schedule.push([Number(new Date(day).toISOString().slice(0, 10).replaceAll('-', '')), name]);
  }
  return schedule;
}

/* Runs in <head>, before the first paint, so the logo is never seen changing. It uses the
   visitor's own date. Adding ?season=diwali to any address previews that one. */
export function seasonScript() {
  return `(function(){try{var d=new Date(),n=d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate(),s='';${JSON.stringify(seasonSchedule())}.forEach(function(e){if(e[0]<=n)s=e[1]});var q=new URLSearchParams(location.search).get('season');if(${JSON.stringify(SEASONS)}.indexOf(q)>-1)s=q;if(s)document.documentElement.dataset.season=s}catch(e){}})()`;
}
