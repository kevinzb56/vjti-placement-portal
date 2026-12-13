import { useEffect, useRef } from 'react';

// The background: slow waves that are always there, and characters that splash out where you press.
const GLYPHS = ' .:-+x*#%@';
const CELL = 12, ROW = 18, LIFE = 1900, SPEED = 0.42, BAND = 90;
const LINES = 7;

type Splash = { x: number; y: number; at: number };

export default function Waves() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d');
    if (!g) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, frame = 0;
    let splashes: Splash[] = [];
    let hover = { x: 0, y: 0, at: -Infinity };

    const waveY = (i: number, x: number, t: number) =>
      h * (0.24 + i * 0.11) + Math.sin(x * 0.0055 + t * 0.00042 + i * 0.55) * (26 + i * 5) + Math.sin(x * 0.0021 - t * 0.00027 + i) * 18;

    const glyph = (x: number, y: number, power: number, t: number) => {
      // Each cell flickers on its own clock.
      const seed = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const jitter = ((seed + Math.floor(t / 130 + seed * 7) * 0.37) % 1) - 0.5;
      const level = Math.min(0.999, Math.max(0, power + jitter * 0.35));
      const c = GLYPHS[Math.floor(level * GLYPHS.length)];
      if (c === ' ') return;
      g.fillStyle = level > 0.66 ? `rgba(255, 90, 31, ${power})` : `rgba(190, 190, 200, ${power * 0.75})`;
      g.fillText(c, x, y);
    };

    // Characters in the box around a point; they are brighter where they cross a wave.
    const field = (cx: number, cy: number, reach: number, t: number, powerAt: (d: number) => number) => {
      for (let x = Math.floor((cx - reach) / CELL) * CELL; x <= cx + reach; x += CELL) {
        if (x < 0 || x > w) continue;
        const crests = Array.from({ length: LINES }, (_, i) => waveY(i, x, t));
        for (let y = Math.floor((cy - reach) / ROW) * ROW; y <= cy + reach; y += ROW) {
          if (y < 0 || y > h) continue;
          let power = powerAt(Math.hypot(x - cx, y - cy));
          if (power <= 0.04) continue;
          if (crests.some((c) => Math.abs(c - y) < ROW)) power = Math.min(1, power * 1.6);
          glyph(x, y, power, t);
        }
      }
    };

    const draw = (t: number) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < LINES; i++) {
        g.beginPath();
        for (let x = 0; x <= w + 12; x += 12) g.lineTo(x, waveY(i, x, t));
        g.strokeStyle = i === 3 ? 'rgba(255, 90, 31, .28)' : `rgba(255, 255, 255, ${0.13 - i * 0.008})`;
        g.lineWidth = 1;
        g.stroke();
      }
      splashes = splashes.filter((s) => t - s.at < LIFE);
      for (const s of splashes) {
        const age = Math.max(0, t - s.at) / LIFE, radius = age * LIFE * SPEED;
        field(s.x, s.y, radius + BAND, t, (d) => (1 - Math.abs(d - radius) / BAND) * (1 - age) * 0.75);
      }
      const rest = (t - hover.at) / 700;
      if (rest < 1) field(hover.x, hover.y, 70, t, (d) => (1 - d / 70) * (1 - rest) * 0.6);
    };

    const loop = (t: number) => { draw(t); frame = requestAnimationFrame(loop); };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.font = "500 12px 'Geist Mono Variable', monospace";
      if (still) draw(0);
    };
    const press = (e: PointerEvent) => { splashes = [...splashes.slice(-4), { x: e.clientX, y: e.clientY, at: performance.now() }]; };
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') hover = { x: e.clientX, y: e.clientY, at: performance.now() }; };

    resize();
    window.addEventListener('resize', resize);
    if (!still) {
      window.addEventListener('pointerdown', press, { passive: true });
      window.addEventListener('pointermove', move, { passive: true });
      frame = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointermove', move);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" />;
}
