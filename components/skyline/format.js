const FORMATS = {
  day: new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
  month: new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }),
};

/* The date `index` days after `start` (YYYY-MM-DD). */
export const dayAt = (start, index) => new Date(Date.parse(start) + index * 86400000);
export const formatDay = (start, index, format = 'day') => FORMATS[format].format(dayAt(start, index));
export const contributionsText = (n) => `${n === 0 ? 'No' : n.toLocaleString('en')} ${n === 1 ? 'contribution' : 'contributions'}`;

/* Daily counts grouped into Sunday-first weeks. `first` is the index of a week's first
   day in `counts`; the weeks at either end may hold fewer than seven days. */
export function toWeeks(start, counts) {
  const offset = dayAt(start, 0).getUTCDay();
  const weeks = [];
  counts.forEach((count, i) => {
    const w = Math.floor((i + offset) / 7);
    weeks[w] ??= { first: i, total: 0, days: [] };
    weeks[w].total += count;
    weeks[w].days.push(count);
  });
  return weeks;
}
