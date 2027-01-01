/* Draws a year of contributions as a single line: a skyline with one rooftop per week,
   starting at the left rail and ending in a red dot, today. Only the week in hand is
   ever filled in. Frames are requested only while something is changing, so a drawing
   nobody is touching costs nothing. */
import { play as playSound } from '@/lib/sound';
import { dayAt, formatDay } from '@/components/skyline/format';
import { drawLeo } from '@/components/skyline/leo';

const PAD = { x: 24, top: 40, bottom: 34 };
const DOT = '#ef4444';
const LAMP = '#ffce78';
const NOTES = 13;
const WEEK_MS = 160;
const DRAW_MS = 1800;
const NAP_AFTER = 4000;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
// Moves `value` towards `target`, equally fast at any frame rate, and lands exactly.
function approach(value, target, dt, ms) {
  const next = value + (target - value) * (1 - Math.exp(-dt / ms));
  return Math.abs(target - next) < 0.01 ? target : next;
}

export function createSkyline(canvas, { start, weeks, onSelect, onPlaying }) {
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const max = Math.max(1, ...weeks.map((week) => week.total));
  // Slightly compressed, so one huge week does not flatten the rest of the year.
  const levels = weeks.map((week) => (week.total / max) ** 0.75);
  const glow = weeks.map(() => 0);
  const months = weeks.flatMap((week, w) => {
    const i = week.days.findIndex((_, d) => dayAt(start, week.first + d).getUTCDate() === 1);
    return i < 0 ? [] : [{ w, label: formatDay(start, week.first + i, 'month') }];
  });
  const last = weeks.length - 1;

  let width = 0;
  let height = 0;
  let pitch = 0;
  let ground = 0;
  let colors = {};
  let font = 'monospace';

  let selected = null;
  let playhead = null;
  let drawn = reduced.matches ? 1 : 0;
  let onScreen = false;
  let frame = 0;
  let previous = 0;
  let napTimer = 0;
  const leo = { at: last - 2, target: last - 2, rise: null, facing: -1, phase: 0, moving: false, asleep: false };

  const left = (w) => PAD.x + w * pitch;
  const rise = (w) => (weeks[w].total ? 5 + levels[w] * (ground - PAD.top - 5) : 0);

  /* ---------- painting ---------- */

  function paintWeek(w) {
    if (!glow[w]) return;
    const x = left(w);
    const roof = ground - rise(w);
    ctx.globalAlpha = glow[w];
    ctx.fillStyle = colors.fg;
    ctx.fillRect(x, roof, pitch, ground - roof);

    // One window per day from Sunday at the top, lit if anything shipped that day.
    const { days } = weeks[w];
    const size = clamp(pitch * 0.26, 2, 4);
    const step = Math.min(size * 2.4, (ground - roof - size) / days.length);
    if (step >= size + 1) {
      days.forEach((count, d) => {
        ctx.globalAlpha = glow[w] * (count ? 1 : 0.25);
        ctx.fillStyle = count && !colors.dark ? LAMP : colors.bg;
        ctx.fillRect(x + (pitch - size) / 2, roof + size + d * step, size, size);
      });
    }
    ctx.globalAlpha = 1;
  }

  function paintLine() {
    ctx.beginPath();
    ctx.moveTo(0, ground);
    ctx.lineTo(left(0), ground);
    weeks.forEach((_, w) => {
      ctx.lineTo(left(w), ground - rise(w));
      ctx.lineTo(left(w + 1), ground - rise(w));
    });
    ctx.strokeStyle = colors.fg;
    ctx.lineWidth = 1.25;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function paintMonths() {
    ctx.font = `10px ${font}`;
    ctx.textAlign = 'left';
    // Every month where there is room, otherwise every second or third, evenly.
    const every = Math.ceil(34 / (pitch * 4));
    for (const [i, { w, label }] of months.entries()) {
      const x = left(w);
      if (i % every || x + 20 > width - 8) continue;
      ctx.fillStyle = selected !== null && Math.abs(selected - w) < 2 ? colors.fg : colors.subtle;
      ctx.fillText(label, x, ground + 20);
    }
  }

  function paintLeo() {
    const x = left(leo.at + 0.5);
    const y = ground - leo.rise;
    drawLeo(ctx, { x, y, scale: 1, facing: leo.facing, phase: leo.phase, pose: leo.moving ? 'run' : leo.asleep ? 'sleep' : 'sit' });
    if (!leo.asleep || leo.moving) return;
    ctx.fillStyle = colors.subtle;
    ctx.font = `9px ${font}`;
    ctx.fillText('z', x + 11 * leo.facing, y - 10);
    ctx.font = `7px ${font}`;
    ctx.fillText('z', x + 17 * leo.facing, y - 17);
  }

  function paint() {
    if (!width) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = colors.line;
    ctx.fillRect(0, ground - 0.5, width, 1);
    paintMonths();

    // The pen: everything right of it is still to be drawn, and the dot rides its tip.
    const tip = left(weeks.length) * ease(drawn);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, drawn < 1 ? tip : width, height);
    ctx.clip();
    weeks.forEach((_, w) => paintWeek(w));
    paintLine();
    ctx.restore();

    const under = clamp(Math.floor((tip - PAD.x) / pitch), -1, last);
    ctx.fillStyle = DOT;
    ctx.beginPath();
    ctx.arc(tip, ground - (under < 0 ? 0 : rise(under)), 3.25, 0, Math.PI * 2);
    ctx.fill();
    if (drawn === 1) paintLeo();
  }

  /* ---------- motion ---------- */

  function stepPlay(dt) {
    if (playhead === null) return false;
    const before = Math.floor(playhead);
    playhead += dt / WEEK_MS;
    const w = Math.floor(playhead);
    if (w > last) {
      stop();
      return true;
    }
    if (w !== before) {
      pick(w);
      if (weeks[w].total) playSound('note', Math.round(levels[w] * (NOTES - 1)), 1);
      if (w % 4 === 0) playSound('bass', (w / 4) % 4);
    }
    return true;
  }

  // A week fills at once and lets go slowly, which leaves a short trail behind a sweep.
  function stepGlow(dt) {
    let busy = false;
    glow.forEach((value, w) => {
      const target = w === selected ? 1 : 0;
      if (value === target) return;
      glow[w] = reduced.matches || target ? target : approach(value, target, dt, 160);
      busy = true;
    });
    return busy;
  }

  /* The roof he stands on is the highest one under his paws, so he never sinks in. */
  function roofAt(at) {
    const reach = 5 / pitch;
    let top = 0;
    for (let w = Math.floor(at + 0.5 - reach); w <= Math.floor(at + 0.5 + reach); w++) if (weeks[w]) top = Math.max(top, rise(w));
    return top;
  }

  function stepLeo(dt) {
    const gap = leo.target - leo.at;
    if (gap) {
      leo.facing = gap > 0 ? 1 : -1;
      // Trots nearby, sprints when he has fallen behind.
      const stride = (clamp(Math.abs(gap) * 5, 5, 45) * dt) / 1000;
      leo.moving = !reduced.matches && Math.abs(gap) > stride;
      leo.at = leo.moving ? leo.at + stride * leo.facing : leo.target;
      leo.phase += dt / 45;
    }
    const roof = roofAt(leo.at);
    leo.rise = leo.rise === null || reduced.matches ? roof : approach(leo.rise, roof, dt, 45);
    return leo.moving || leo.rise !== roof;
  }

  function stepPen(dt) {
    if (drawn === 1 || !onScreen) return false;
    drawn = Math.min(1, drawn + dt / DRAW_MS);
    return true;
  }

  function tick(now) {
    frame = 0;
    // A long pause (hidden tab, slow device) must not make everything jump.
    const dt = Math.min(48, now - (previous || now - 16));
    previous = now;
    const busy = [stepPlay(dt), stepPen(dt), stepGlow(dt), stepLeo(dt)].some(Boolean);
    paint();
    if (busy) wake();
    else previous = 0;
  }
  function wake() {
    if (!frame && width) frame = requestAnimationFrame(tick);
  }

  // Left alone, he curls up on the quietest rooftop nearby.
  function scheduleNap() {
    clearTimeout(napTimer);
    napTimer = setTimeout(() => {
      if (selected !== null) return;
      const from = Math.round(leo.at);
      for (let w = Math.max(0, from - 4); w <= Math.min(last, from + 4); w++) if (weeks[w].total < weeks[leo.target].total) leo.target = w;
      leo.asleep = true;
      wake();
    }, NAP_AFTER);
  }

  /* ---------- control ---------- */

  function pick(w) {
    if (w === selected) return false;
    selected = w;
    onSelect(w);
    if (w === null) scheduleNap();
    else {
      clearTimeout(napTimer);
      leo.asleep = false;
      leo.target = w;
    }
    wake();
    return true;
  }

  function select(w) {
    stop();
    if (pick(w) && w !== null && weeks[w].total) playSound('note', Math.round(levels[w] * (NOTES - 1)), 0.6);
  }

  /* A piano key lands somewhere along the year, 0 to 1. Leo runs there and hops. */
  function strike(at) {
    stop();
    drawn = 1;
    pick(Math.round(at * last));
    if (!reduced.matches) leo.rise += 12;
    wake();
  }

  function play() {
    drawn = 1;
    playhead = -0.001;
    onPlaying(true);
    wake();
  }

  function stop() {
    if (playhead === null) return;
    playhead = null;
    onPlaying(false);
    pick(null);
  }

  /* ---------- pointer ---------- */

  /* Mouse or finger, a sweep walks the weeks. Anywhere above or below a rooftop counts,
     so thin weeks on a phone are as easy to reach as tall ones. */
  function onPointer(e) {
    // While the year plays, a resting or passing mouse leaves it alone.
    if (playhead !== null && e.type === 'pointermove') return;
    if (e.pointerType !== 'mouse' && e.type === 'pointermove' && !e.isPrimary) return;
    const x = e.clientX - canvas.getBoundingClientRect().left;
    select(clamp(Math.floor((x - PAD.x) / pitch), 0, last));
  }
  const onPointerLeave = (e) => e.pointerType === 'mouse' && playhead === null && select(null);

  /* ---------- environment ---------- */

  function readTheme() {
    const style = getComputedStyle(document.documentElement);
    const token = (name) => style.getPropertyValue(name).trim();
    colors = { bg: token('--bg'), fg: token('--fg'), line: token('--line'), subtle: token('--subtle'), dark: document.documentElement.dataset.theme === 'dark' };
    font = getComputedStyle(document.body).getPropertyValue('--font-geist-mono') || 'monospace';
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    pitch = (width - PAD.x * 2) / weeks.length;
    ground = height - PAD.bottom;
    leo.rise = roofAt(leo.at);
    paint();
    wake();
  }

  const sizes = new ResizeObserver(resize);
  const themes = new MutationObserver(() => {
    readTheme();
    paint();
  });
  const views = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) wake();
      else stop();
    },
    { threshold: 0.4 }
  );

  readTheme();
  sizes.observe(canvas);
  views.observe(canvas);
  themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const handlers = { pointerdown: onPointer, pointermove: onPointer, pointerleave: onPointerLeave };
  Object.entries(handlers).forEach(([type, fn]) => canvas.addEventListener(type, fn));
  scheduleNap();

  return {
    select,
    strike,
    play,
    stop,
    destroy() {
      cancelAnimationFrame(frame);
      clearTimeout(napTimer);
      sizes.disconnect();
      views.disconnect();
      themes.disconnect();
      Object.entries(handlers).forEach(([type, fn]) => canvas.removeEventListener(type, fn));
    },
  };
}
