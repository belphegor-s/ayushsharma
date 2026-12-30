/* Leo, a yellow lab about 22 units long, drawn from a few strokes. The origin is the
   ground under his middle and he faces right. `phase` drives his legs while he runs. */
const COAT = '#dba75f';
const SHADE = '#b98340';
const INK = '#2a1c10';

function line(ctx, width, color, points) {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  if (points.length === 6) ctx.quadraticCurveTo(points[2], points[3], points[4], points[5]);
  else ctx.lineTo(points[2], points[3]);
  ctx.stroke();
}

function oval(ctx, x, y, rx, ry, color, turn = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

function head(ctx, x, y) {
  oval(ctx, x + 3.1, y + 1, 2.7, 1.7, COAT, 0.12);
  oval(ctx, x, y, 3.3, 3.1, COAT);
  oval(ctx, x - 1.5, y + 1, 1.35, 2.7, SHADE, 0.25);
  oval(ctx, x + 5.3, y + 0.5, 0.85, 0.75, INK);
  oval(ctx, x + 1.4, y - 0.6, 0.55, 0.6, INK);
}

export function drawLeo(ctx, { x, y, scale, facing, pose, phase }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (pose === 'sleep') {
    oval(ctx, -1, -3.4, 7.4, 3.6, COAT);
    line(ctx, 1.9, SHADE, [-7.5, -2.6, -6, -0.6, 0, -1]);
    oval(ctx, 5.6, -2.7, 3.1, 2.5, COAT);
    oval(ctx, 8.2, -1.7, 2.2, 1.4, COAT);
    oval(ctx, 4.4, -2.2, 1.3, 2.1, SHADE, 0.5);
    oval(ctx, 10, -2, 0.75, 0.7, INK);
    line(ctx, 0.6, INK, [6.3, -3.1, 6.9, -2.7, 7.5, -3.1]);
  } else if (pose === 'sit') {
    line(ctx, 1.8, COAT, [-5, -1.6, -9, -1, -9.6, -4]);
    oval(ctx, -2.6, -3.6, 3.9, 3.7, COAT);
    line(ctx, 6.4, COAT, [-1.8, -5.2, 1.8, -9.4]);
    line(ctx, 2.1, SHADE, [0.6, -5, 1.2, -1]);
    line(ctx, 2.1, COAT, [2.8, -7, 3.2, -1]);
    line(ctx, 2, COAT, [-3.4, -1, 0.4, -1]);
    head(ctx, 3.4, -13.4);
  } else {
    const swing = Math.sin(phase) * 3.2;
    line(ctx, 1.9, SHADE, [-4.6, -6, -4.6 - swing, -1]);
    line(ctx, 1.9, SHADE, [4.2, -6, 4.2 + swing, -1]);
    line(ctx, 1.8, COAT, [-6.4, -8.6, -9.6, -10, -10.4, -13 + Math.cos(phase) * 1.2]);
    line(ctx, 6.6, COAT, [-3.8, -7.4, 3.8, -7.8]);
    line(ctx, 2, COAT, [-5.2, -6, -5.2 + swing, -1]);
    line(ctx, 2, COAT, [5, -6, 5 - swing, -1]);
    line(ctx, 4.4, COAT, [4.4, -8.6, 7, -11.2]);
    head(ctx, 7.8, -12.4);
  }
  ctx.restore();
}
