/* Draws the season across the page: a few small, faint things drifting slowly, there if you
   look for them. They are clearest in the margins and fade over the content column, so the
   page reads the same with them as without.

   Everything is painted once onto a sprite and then only moved, so a frame is a handful of
   drawImage calls. It stops while the tab is hidden. Light and dark each get their own ink:
   snow on a white page is drawn a cool grey, or there would be nothing to see. */

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const INK = {
  light: { snow: '#8296b0', gold: '#d18a0b', red: '#dc2626', blue: '#4f7cc4', night: '#262626' },
  dark: { snow: '#e6eefb', gold: '#fbbf4a', red: '#f0564a', blue: '#8fb4f5', night: '#a3a3a3' },
};

/* A square canvas with the origin in the middle and one unit as its half width. */
function sprite(px, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(px);
  const ctx = canvas.getContext('2d');
  ctx.translate(px / 2, px / 2);
  ctx.scale(px / 2, px / 2);
  ctx.lineCap = ctx.lineJoin = 'round';
  paint(ctx);
  return canvas;
}

/* ---------- drawings ---------- */

const dot = (color) => (ctx) => {
  const soft = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  soft.addColorStop(0, color);
  soft.addColorStop(0.45, color);
  soft.addColorStop(1, `${color}00`);
  ctx.fillStyle = soft;
  ctx.fillRect(-1, -1, 2, 2);
};

/* A six-armed crystal. `twigs` are [distance along the arm, length] pairs. */
const crystal = (color, twigs) => (ctx) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.13;
  ctx.beginPath();
  for (let arm = 0; arm < 6; arm++) {
    ctx.save();
    ctx.rotate((arm * TAU) / 6);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -0.92);
    for (const [at, length] of twigs) {
      ctx.moveTo(-length * 0.8, -at - length * 0.6);
      ctx.lineTo(0, -at);
      ctx.lineTo(length * 0.8, -at - length * 0.6);
    }
    ctx.restore();
  }
  ctx.stroke();
};
const CRYSTALS = [[[0.5, 0.36]], [[0.36, 0.42]]];

const glow = (color) => (ctx) => {
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  halo.addColorStop(0, color);
  halo.addColorStop(0.16, color);
  halo.addColorStop(0.24, `${color}40`);
  halo.addColorStop(1, `${color}00`);
  ctx.fillStyle = halo;
  ctx.fillRect(-1, -1, 2, 2);
};

const lantern = (red, gold) => (ctx) => {
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.ellipse(0, -0.12, 0.62, 0.5, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 0.06;
  ctx.beginPath();
  ctx.ellipse(0, -0.12, 0.26, 0.5, 0, 0, TAU);
  ctx.moveTo(0, -0.95);
  ctx.lineTo(0, -0.66);
  for (const x of [-0.08, 0, 0.08]) {
    ctx.moveTo(x, 0.44);
    ctx.lineTo(x * 1.5, 0.92);
  }
  ctx.stroke();
  ctx.fillStyle = gold;
  ctx.fillRect(-0.24, -0.68, 0.48, 0.12);
  ctx.fillRect(-0.24, 0.32, 0.48, 0.12);
};

/* Wings are drawn at full stretch and squeezed sideways to flap. */
const bat = (color) => (ctx) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -0.12);
  for (const s of [1, -1]) {
    ctx.moveTo(0, 0.3);
    ctx.quadraticCurveTo(s * 0.12, 0.08, s * 0.32, 0.2);
    ctx.quadraticCurveTo(s * 0.44, 0, s * 0.64, 0.12);
    ctx.quadraticCurveTo(s * 0.74, -0.06, s, -0.02);
    ctx.quadraticCurveTo(s * 0.78, -0.42, s * 0.42, -0.34);
    ctx.quadraticCurveTo(s * 0.3, -0.14, s * 0.12, -0.16);
    ctx.lineTo(s * 0.11, -0.34);
    ctx.lineTo(0, -0.22);
  }
  ctx.fill();
};

/* ---------- things that drift ---------- */

/* Each returns how many to draw and how one is born, moves and looks. `depth` runs from 0,
   far away, to 1, close by: nearer things are larger, faster and move more on scroll. */
const KINDS = {
  snow: (ink, density = 1) => ({
    count: (area) => Math.min(44, area / 24000) * density,
    looks: [sprite(16, dot(ink.snow)), ...CRYSTALS.map((twigs) => sprite(36, crystal(ink.snow, twigs)))],
    spawn(p, looks) {
      const near = p.depth > 0.8;
      p.look = near ? pick(looks.slice(1)) : looks[0];
      p.size = near ? rand(8, 12) : 2.5 + p.depth * 3.5;
      p.alpha = near ? rand(0.4, 0.6) : 0.35 + p.depth * 0.35;
      p.vy = 10 + p.depth * 18;
      p.sway = rand(4, 10);
      p.turn = near ? rand(-0.25, 0.25) : 0;
    },
    move(p, dt, time, wind) {
      p.x += (wind * (0.3 + p.depth) + Math.cos(time * 0.7 + p.seed) * p.sway) * dt;
      p.y += p.vy * dt;
      p.angle += p.turn * dt;
    },
  }),

  embers: (ink) => ({
    count: (area) => Math.min(20, area / 50000),
    looks: [sprite(64, glow(ink.gold))],
    spawn(p, looks) {
      p.look = looks[0];
      p.size = 8 + p.depth * 11;
      p.vy = -(6 + p.depth * 11);
    },
    move(p, dt, time) {
      p.x += Math.sin(time * 0.6 + p.seed) * 9 * dt;
      p.y += p.vy * dt;
      p.alpha = 0.4 + 0.22 * Math.sin(time * 1.1 + p.seed * 3);
    },
  }),

  lanterns: (ink) => ({
    count: (area) => Math.min(6, 2 + area / 300000),
    looks: [sprite(96, lantern(ink.red, ink.gold))],
    spawn(p, looks) {
      p.look = looks[0];
      p.size = 13 + p.depth * 10;
      p.alpha = 0.3 + p.depth * 0.25;
      p.vy = -(5 + p.depth * 8);
    },
    move(p, dt, time) {
      p.x += Math.sin(time * 0.4 + p.seed) * 7 * dt;
      p.y += p.vy * dt;
      p.angle = Math.sin(time * 0.8 + p.seed) * 0.12;
    },
  }),

  bats: (ink) => ({
    count: (area) => Math.min(5, 3 + area / 600000),
    looks: [sprite(96, bat(ink.night))],
    spawn(p, looks) {
      p.look = looks[0];
      p.size = 12 + p.depth * 9;
      p.alpha = 0.3 + p.depth * 0.25;
      p.vx = (p.seed > TAU / 2 ? 1 : -1) * (20 + p.depth * 22);
    },
    move(p, dt, time) {
      p.x += p.vx * dt;
      p.y += Math.sin(time * 1.3 + p.seed) * 22 * dt;
      p.angle = Math.sin(time * 1.3 + p.seed) * 0.14;
      p.squeeze = 0.62 + 0.38 * Math.sin(time * 8 + p.seed * 4);
    },
  }),
};

/* ---------- fireworks ---------- */

/* A small thin-lined burst every few seconds, high up and never a flash: each fades in as
   it opens and out as it falls. */
function createFireworks(ink) {
  const colors = [ink.gold, ink.red, ink.blue];
  let shells = [];
  let next = 1;

  const launch = (width, height) => {
    const y = rand(0.14, 0.42) * height;
    return { x: rand(0.1, 0.9) * width, y, from: y + height * 0.35, rise: rand(0.8, 1.1), age: 0, reach: rand(26, 44), color: pick(colors), rays: pick([10, 12, 14]), tilt: rand(0, 1) };
  };

  return (ctx, dt, width, height, presence) => {
    next -= dt;
    if (next <= 0) {
      shells.push(launch(width, height));
      next = rand(4, 7);
    }
    ctx.lineCap = 'round';
    shells = shells.filter((shell) => {
      shell.age += dt;
      ctx.strokeStyle = ctx.fillStyle = shell.color;
      if (shell.age < shell.rise) {
        const t = shell.age / shell.rise;
        const y = shell.from + (shell.y - shell.from) * (1 - (1 - t) ** 2);
        ctx.globalAlpha = 0.3 * t * presence(shell.x);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(shell.x, y);
        ctx.lineTo(shell.x, y + 10 * (1 - t) + 2);
        ctx.stroke();
        return true;
      }

      const t = (shell.age - shell.rise) / 1.9;
      if (t >= 1) return false;
      const open = 1 - (1 - t) ** 3;
      const tail = Math.max(0, 1 - (1 - Math.max(0, t - 0.14)) ** 3);
      const fall = 14 * t * t;
      ctx.globalAlpha = Math.min(1, t * 12) * (1 - t) * 0.7 * presence(shell.x);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < shell.rays * 2; i++) {
        // Every other ray is short, for a second ring inside the first.
        const reach = shell.reach * (i % 2 ? 0.55 : 1);
        const a = ((i + shell.tilt) * TAU) / (shell.rays * 2);
        ctx.moveTo(shell.x + Math.cos(a) * reach * tail, shell.y + Math.sin(a) * reach * tail + fall * 0.8);
        ctx.lineTo(shell.x + Math.cos(a) * reach * open, shell.y + Math.sin(a) * reach * open + fall);
      }
      ctx.stroke();
      return true;
    });
    ctx.globalAlpha = 1;
  };
}

/* ---------- putting it together ---------- */

const SCENES = {
  winter: (ink) => ({ kind: KINDS.snow(ink) }),
  christmas: (ink) => ({ kind: KINDS.snow(ink) }),
  'new-year': (ink) => ({ kind: KINDS.snow(ink, 0.6), extra: createFireworks(ink) }),
  'lunar-new-year': (ink) => ({ kind: KINDS.lanterns(ink) }),
  halloween: (ink) => ({ kind: KINDS.bats(ink) }),
  diwali: (ink) => ({ kind: KINDS.embers(ink) }),
};

const EDGE = 40;
// Half the content column (max-w-4xl), and how much is left of anything passing over it.
const COLUMN = 448;
const HUSH = 0.45;

export function createAtmosphere(canvas, season) {
  const ctx = canvas.getContext('2d');
  const root = document.documentElement;
  let scene;
  let things = [];
  let width = 0;
  let height = 0;
  let ratio = 1;
  let frame = 0;
  let previous = 0;
  let time = rand(0, 100);
  let scrolled = window.scrollY;
  let fade = 0;

  const spawn = () => {
    const p = { x: rand(0, width), y: rand(-EDGE, height + EDGE), depth: Math.random(), seed: rand(0, TAU), angle: rand(0, TAU), alpha: 1, squeeze: 1 };
    scene.kind.spawn(p, scene.kind.looks);
    return p;
  };

  function fill() {
    const wanted = Math.round(scene.kind.count(width * height));
    things.length = Math.min(things.length, wanted);
    while (things.length < wanted) things.push(spawn());
  }

  function resize() {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    const nextRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (nextWidth === width && nextHeight === height && nextRatio === ratio) return;
    width = nextWidth;
    height = nextHeight;
    ratio = nextRatio;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    fill();
  }

  function dress() {
    scene = SCENES[season](INK[root.dataset.theme === 'dark' ? 'dark' : 'light']);
    things = [];
    fill();
  }

  // Leaving by one side means coming back on the other, so the count never changes.
  const wrap = (value, size) => (value < -EDGE ? value + size + EDGE * 2 : value > size + EDGE ? value - size - EDGE * 2 : value);

  // Full strength out in the margins, easing down to HUSH over the content.
  const presence = (x) => HUSH + (1 - HUSH) * Math.max(0, Math.min(1, (Math.abs(x - width / 2) - COLUMN) / 80));

  function draw(now) {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    time += dt;
    fade = Math.min(1, fade + dt / 2.5);

    // Capped, so jumping down the page does not whip everything past.
    const lift = Math.max(-60, Math.min(60, window.scrollY - scrolled));
    scrolled = window.scrollY;
    const wind = Math.sin(time * 0.13) * 8 + Math.sin(time * 0.37) * 4;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    for (const p of things) {
      scene.kind.move(p, dt, time, wind);
      p.x = wrap(p.x, width);
      p.y = wrap(p.y - lift * p.depth * 0.5, height);
      ctx.globalAlpha = p.alpha * fade * presence(p.x);
      const cos = Math.cos(p.angle) * ratio;
      const sin = Math.sin(p.angle) * ratio;
      ctx.setTransform(cos * p.squeeze, sin * p.squeeze, -sin, cos, p.x * ratio, p.y * ratio);
      ctx.drawImage(p.look, -p.size / 2, -p.size / 2, p.size, p.size);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalAlpha = 1;
    scene.extra?.(ctx, dt, width, height, presence);
  }

  const pause = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const play = () => {
    if (frame || document.hidden) return;
    previous = performance.now();
    scrolled = window.scrollY;
    frame = requestAnimationFrame(draw);
  };
  const onVisibility = () => (document.hidden ? pause() : play());

  dress();
  resize();
  play();

  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const themes = new MutationObserver(dress);
  themes.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', onVisibility);

  return {
    destroy() {
      pause();
      sizes.disconnect();
      themes.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
