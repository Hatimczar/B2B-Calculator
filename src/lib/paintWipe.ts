/**
 * Paint-pour wipe: the new theme floods in from the top like wet paint, with a
 * wobbly front and drips that run ahead of it. Returns polygon() clip-paths with
 * the same vertex count in every frame, so the browser can tween between them.
 */
export function paintKeyframes(W: number, H: number, frames = 44): string[] {
  const N = Math.min(140, Math.max(60, Math.round(W / 7)));
  const xs = Array.from({ length: N + 1 }, (_, i) => (i / N) * W);

  // Drip lengths: a gentle wave + a slant, plus a handful of round-tipped drips
  const phase = Math.random() * Math.PI * 2;
  const wave = xs.map((x) => Math.sin((x / W) * Math.PI * 2 * 1.3 + phase) * 16 + Math.sin((x / W) * Math.PI * 2 * 3.1 + phase * 2) * 7);
  const drips = new Array(N + 1).fill(0);
  const count = Math.max(6, Math.round(W / 60));
  for (let k = 0; k < count; k++) {
    const cx = Math.random() * W;
    const halfW = (W < 600 ? 12 : 18) + Math.random() * (W < 600 ? 16 : 30);
    const len = H * (0.05 + Math.random() * 0.17);
    for (let i = 0; i <= N; i++) {
      const u = (xs[i] - cx) / halfW;
      if (Math.abs(u) < 1) drips[i] = Math.max(drips[i], len * Math.pow(1 - Math.pow(Math.abs(u), 2.6), 0.5));
    }
  }
  const raw = xs.map((_, i) => wave[i] + drips[i]);
  const min = Math.min(...raw);
  const d = raw.map((v) => v - min); // ≥ 0
  const maxD = Math.max(...d) + 2;

  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const out: string[] = [];
  for (let f = 0; f <= frames; f++) {
    const front = -maxD + (H + maxD) * ease(f / frames);
    const pts: string[] = [`0px -2px`, `${W}px -2px`];
    for (let i = N; i >= 0; i--) {
      // drips run slightly ahead as the front moves, then settle into the fill
      const stretch = 1 + 0.35 * Math.sin(Math.PI * (f / frames));
      pts.push(`${xs[i].toFixed(1)}px ${(front + d[i] * stretch).toFixed(1)}px`);
    }
    out.push(`polygon(${pts.join(',')})`);
  }
  // Land exactly on full coverage
  out[frames] = `polygon(0px -2px,${W}px -2px,${W}px ${H + 2}px,0px ${H + 2}px)`;
  return out;
}
