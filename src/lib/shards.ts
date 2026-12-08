/**
 * A small glass-fracture engine shared by the hero portrait and the page-wide glass pane.
 * Fractures are radial: rays leave the impact point and rings cross them, the way tempered glass breaks.
 * Shared vertices are jittered once, so the shards always tile back into the original pane.
 */

export type Pt = { x: number; y: number };

export type Shard = {
  poly: Pt[];
  /** Home centroid, in pane coordinates. */
  hx: number;
  hy: number;
  /** Current pose. */
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  va: number;
  /** Rough radius, for floor and wall contact. */
  r: number;
  /** Ring index: 0 at the impact point, growing outward. */
  ring: number;
  /** Pose a rebuild starts from, and its stagger. */
  fx: number;
  fy: number;
  fa: number;
  delay: number;
  sprite?: HTMLCanvasElement;
  /** Sprite bounds relative to the home centroid. */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  glint: boolean;
};

export type Fracture = {
  shards: Shard[];
  /** The crack lines, for drawing a pane that has cracked but not yet fallen. */
  rays: Pt[][];
  rings: Pt[][];
  impact: Pt;
  maxR: number;
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function fracture(w: number, h: number, impact: Pt, density = 1): Fracture {
  const corners = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: 0, y: h },
    { x: w, y: h },
  ];
  const maxR = Math.max(...corners.map((c) => Math.hypot(c.x - impact.x, c.y - impact.y))) * 1.08;
  const rays = Math.round(11 + 5 * density);
  const step = (Math.PI * 2) / rays;
  const angles = Array.from({ length: rays }, (_, i) => i * step + rand(-0.32, 0.32) * step);

  const radii = [0];
  let r = rand(14, 26);
  while (r < maxR) {
    radii.push(r);
    r *= rand(1.38, 1.7) / Math.sqrt(density);
  }
  radii.push(maxR);

  // pts[k][i]: ring k, ray i. Ring 0 is the impact point itself.
  const pts: Pt[][] = radii.map((rad, k) =>
    angles.map((ang) => {
      if (k === 0) return { ...impact };
      const rr = rad * (k === radii.length - 1 ? 1 : rand(0.88, 1.12));
      const aa = ang + rand(-0.07, 0.07);
      return { x: impact.x + Math.cos(aa) * rr, y: impact.y + Math.sin(aa) * rr };
    }),
  );

  const polys: { poly: Pt[]; ring: number }[] = [];
  for (let k = 0; k < radii.length - 1; k++) {
    for (let i = 0; i < rays; i++) {
      const j = (i + 1) % rays;
      if (k === 0) {
        polys.push({ poly: [impact, pts[1][i], pts[1][j]], ring: 0 });
        continue;
      }
      const quad = [pts[k][i], pts[k + 1][i], pts[k + 1][j], pts[k][j]];
      // Split some cells along a diagonal so the shards are not all the same shape.
      if (Math.random() < 0.45) {
        polys.push({ poly: [quad[0], quad[1], quad[2]], ring: k });
        polys.push({ poly: [quad[0], quad[2], quad[3]], ring: k });
      } else polys.push({ poly: quad, ring: k });
    }
  }

  const shards = polys
    .filter(({ poly }) => {
      // Keep only cells that overlap the pane.
      const xs = poly.map((p) => p.x);
      const ys = poly.map((p) => p.y);
      return Math.max(...xs) > 0 && Math.min(...xs) < w && Math.max(...ys) > 0 && Math.min(...ys) < h;
    })
    .map(({ poly, ring }) => {
      const cx = poly.reduce((s, p) => s + p.x, 0) / poly.length;
      const cy = poly.reduce((s, p) => s + p.y, 0) / poly.length;
      const r = Math.max(...poly.map((p) => Math.hypot(p.x - cx, p.y - cy)));
      return {
        poly,
        hx: cx,
        hy: cy,
        x: cx,
        y: cy,
        a: 0,
        vx: 0,
        vy: 0,
        va: 0,
        r,
        ring,
        fx: cx,
        fy: cy,
        fa: 0,
        delay: 0,
        sx: 0,
        sy: 0,
        sw: 0,
        sh: 0,
        glint: Math.random() < 0.12,
      } satisfies Shard;
    });

  return {
    shards,
    rays: angles.map((_, i) => pts.map((ring) => ring[i])),
    rings: pts.slice(1, -1),
    impact,
    maxR,
  };
}

/**
 * Bakes each shard's piece of `source` into its own small canvas, so a frame is one drawImage per shard.
 * Shards that land on transparent pixels are dropped.
 */
export function bake(
  shards: Shard[],
  source: CanvasImageSource | null,
  w: number,
  h: number,
  dpr: number,
  edge: string,
  fill?: (ctx: CanvasRenderingContext2D, s: Shard) => void,
) {
  const kept: Shard[] = [];
  for (const s of shards) {
    const xs = s.poly.map((p) => p.x);
    const ys = s.poly.map((p) => p.y);
    const bx = Math.max(0, Math.floor(Math.min(...xs)) - 1);
    const by = Math.max(0, Math.floor(Math.min(...ys)) - 1);
    const bw = Math.min(w, Math.ceil(Math.max(...xs)) + 1) - bx;
    const bh = Math.min(h, Math.ceil(Math.max(...ys)) + 1) - by;
    if (bw < 2 || bh < 2) continue;
    const c = document.createElement("canvas");
    c.width = Math.ceil(bw * dpr);
    c.height = Math.ceil(bh * dpr);
    const ctx = c.getContext("2d", { willReadFrequently: !!source })!;
    ctx.scale(dpr, dpr);
    ctx.translate(-bx, -by);
    ctx.beginPath();
    s.poly.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.save();
    ctx.clip();
    if (source) ctx.drawImage(source, 0, 0, w, h);
    if (fill) fill(ctx, s);
    ctx.restore();

    if (source) {
      // Drop shards that are (almost) all transparent: they would be invisible glass.
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      let solid = 0;
      for (let i = 3; i < data.length; i += 16) if (data[i] > 40) solid++;
      if (solid / (data.length / 16) < 0.03) continue;
      // Keep the glass edge only where there is something to edge.
      ctx.globalCompositeOperation = "source-atop";
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = s.glint ? "rgba(255, 90, 31, 0.9)" : edge;
    ctx.stroke();
    s.sprite = c;
    s.sx = bx - s.hx;
    s.sy = by - s.hy;
    s.sw = bw;
    s.sh = bh;
    kept.push(s);
  }
  return kept;
}

/** Sends every shard flying away from the impact, harder the closer it was. */
export function burst(f: Fracture, power: number) {
  for (const s of f.shards) {
    const dx = s.hx - f.impact.x;
    const dy = s.hy - f.impact.y;
    const d = Math.hypot(dx, dy) || 1;
    const falloff = 1 - Math.min(1, d / f.maxR) * 0.7;
    const speed = (260 + 1100 * power) * falloff * rand(0.6, 1.25);
    s.vx = (dx / d) * speed + rand(-60, 60);
    s.vy = (dy / d) * speed - rand(80, 380) * power;
    s.va = rand(-9, 9) * (0.4 + power);
  }
}

/** One physics step: gravity, air drag, and bounces off the floor and the side walls of `box`. */
export function step(
  shards: Shard[],
  dt: number,
  box: { left: number; right: number; floor: number },
  gravity = 2600,
) {
  let moving = false;
  for (const s of shards) {
    s.vy += gravity * dt;
    s.vx *= 1 - 0.25 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.a += s.va * dt;
    const rest = s.r * 0.45;
    if (s.y + rest > box.floor) {
      s.y = box.floor - rest;
      if (Math.abs(s.vy) > 60) moving = true;
      s.vy *= -0.28;
      s.vx *= 0.78;
      s.va = s.va * 0.6 + s.vx * 0.002;
    }
    if (s.x - rest < box.left) {
      s.x = box.left + rest;
      s.vx = Math.abs(s.vx) * 0.4;
    } else if (s.x + rest > box.right) {
      s.x = box.right - rest;
      s.vx = -Math.abs(s.vx) * 0.4;
    }
    if (Math.abs(s.vx) > 8 || Math.abs(s.vy) > 30) moving = true;
  }
  return moving;
}

/** Draws every shard at its current pose. `ox, oy` place the pane inside the canvas. */
export function draw(ctx: CanvasRenderingContext2D, shards: Shard[], dpr: number, ox: number, oy: number) {
  for (const s of shards) {
    if (!s.sprite) continue;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(ox + s.x, oy + s.y);
    ctx.rotate(s.a);
    ctx.drawImage(s.sprite, s.sx, s.sy, s.sw, s.sh);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** Draws the crack pattern grown to `reach` pixels from the impact, while the pane still holds. */
export function drawCracks(
  ctx: CanvasRenderingContext2D,
  f: Fracture,
  reach: number,
  dpr: number,
  ox: number,
  oy: number,
  color: string,
) {
  ctx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = color;
  ctx.beginPath();
  for (const ray of f.rays) {
    let prev = ray[0];
    ctx.moveTo(prev.x, prev.y);
    for (const p of ray.slice(1)) {
      const d = Math.hypot(p.x - f.impact.x, p.y - f.impact.y);
      if (d > reach) {
        // Grow the last segment partway.
        const pd = Math.hypot(prev.x - f.impact.x, prev.y - f.impact.y);
        const t = Math.max(0, (reach - pd) / Math.max(1, d - pd));
        ctx.lineTo(prev.x + (p.x - prev.x) * t, prev.y + (p.y - prev.y) * t);
        break;
      }
      ctx.lineTo(p.x, p.y);
      prev = p;
    }
  }
  for (const ring of f.rings) {
    const d = Math.hypot(ring[0].x - f.impact.x, ring[0].y - f.impact.y);
    if (d > reach * 0.85) break;
    ring.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
  }
  ctx.stroke();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

export const easeOutBack = (t: number) => {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
export const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

/** Records where each shard is now, so a rebuild can tween it home from there. */
export function prepareRebuild(shards: Shard[], stagger = 260) {
  for (const s of shards) {
    s.fx = s.x;
    s.fy = s.y;
    s.fa = s.a;
    s.delay = s.ring * 40 + Math.random() * stagger;
  }
}

/** Tweens shards home. Returns true once every shard is in place. */
export function rebuild(shards: Shard[], elapsed: number, duration = 850) {
  let done = true;
  for (const s of shards) {
    const t = Math.min(1, Math.max(0, (elapsed - s.delay) / duration));
    if (t < 1) done = false;
    const e = easeOutBack(t);
    s.x = s.fx + (s.hx - s.fx) * e;
    s.y = s.fy + (s.hy - s.fy) * e;
    // Unwind the shortest way round.
    const turns = Math.round(s.fa / (Math.PI * 2)) * Math.PI * 2;
    s.a = (s.fa - turns) * (1 - easeOutQuart(t));
  }
  return done;
}
