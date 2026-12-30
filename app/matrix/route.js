const WORDS = ['Longing', 'Rusted', 'Seventeen', 'Daybreak', 'Furnace', 'Nine', 'Benign', 'Homecoming', 'One', 'FreightCar'];
const ID_LENGTH = 12;
const BEAT_MS = 800;
const HOME = 'https://ayushsharma.me';

const EVENTS = [
  ...WORDS.map((word, i) => `id: ${word.padEnd(ID_LENGTH, '_')}\ndata: ${i}\n\n`),
  'id: FINAL________\ndata: ...you waited? get a life.\n\n',
  // Closing note for anyone who does not recognise the words.
  [
    'What was that?',
    'The ten trigger words that wake the Winter Soldier, Bucky Barnes, in Captain America: Civil War (2016).',
    'Said in order, they switch off his free will. You found them behind the red dot in my name.',
    `Back to safety: ${HOME}`,
  ]
    .map((line) => `data: ${line}\n`)
    .join('') + '\n',
];

/* What a browser gets. Shown raw, the stream arrives in clumps: Chrome throttles how
   often it paints incoming text, and a proxy may merge events on the way. So the page
   carries the whole text and public/matrix.js types it out, with a score to match. Screen
   readers get it in one piece, as does anyone who prefers reduced motion. */
const TEXT = EVENTS.join('').trimEnd();
const LINKED = TEXT.replace(HOME, `<a href="/">${HOME}</a>`);
const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<script>matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.add('typing')</script>
<title>Ready to comply? · Ayush Sharma</title>
<style>
:root { color-scheme: light dark; }
body { margin: 0; padding: 20px; background: light-dark(#fff, #0a0a0a); color: light-dark(#0a0a0a, #ededed); }
pre { margin: 0; font: 13px/1.6 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
a { color: inherit; text-underline-offset: 4px; }
#caret { display: inline-block; width: 7px; height: 7px; margin-left: 3px; border-radius: 50%; background: #ef4444; }
#typed { display: none; }
.typing #typed { display: block; }
#sound { position: fixed; top: 10px; right: 12px; min-height: 28px; padding: 0 10px; border: 1px solid light-dark(#dadada, #2e2e2e); border-radius: 6px; background: light-dark(#fff, #0a0a0a); color: inherit; font: 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; cursor: pointer; }
#sound[hidden] { display: none; }
:focus-visible { outline: 2px solid; outline-offset: 2px; }
.hidden, .typing #full { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
</head>
<body>
<main>
<h1 class="hidden">The Winter Soldier's trigger words</h1>
<pre id="full">${LINKED}</pre>
<pre id="typed" aria-hidden="true"><span></span><i id="caret"></i></pre>
</main>
<button id="sound" type="button" hidden>Sound on</button>
<script id="events" type="application/json">${JSON.stringify(EVENTS)}</script>
<script src="/matrix.js" onerror="document.documentElement.classList.remove('typing')"></script>
</body>
</html>`;

function stream() {
  const encoder = new TextEncoder();
  let timer;
  return new ReadableStream({
    start(controller) {
      let next = 0;
      timer = setInterval(() => {
        controller.enqueue(encoder.encode(EVENTS[next++]));
        if (next < EVENTS.length) return;
        clearInterval(timer);
        controller.close();
      }, BEAT_MS);
    },
    // The visitor left before the end.
    cancel: () => clearInterval(timer),
  });
}

export async function GET(request) {
  if (request.headers.get('accept')?.includes('text/html')) {
    return new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', Vary: 'Accept' } });
  }
  return new Response(stream(), {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Vary: 'Accept', Connection: 'keep-alive' },
  });
}
