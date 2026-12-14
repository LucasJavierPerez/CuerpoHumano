// The two figures. Everything is stored in the male frame; a smooth warp carries it to the female one.
export async function readWarp(record, gunzip) {
  const raw = new Int16Array((await gunzip(Uint8Array.from(atob(record.data), (c) => c.charCodeAt(0)))).slice().buffer);
  const [nx, ny, nz] = record.size, count = nx * ny * nz, grid = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i += nz) for (let k = 0, sum = 0; k < nz; k++) grid[i + k] = (sum += raw[i + k]) * record.unit;
  const [ox, oy, oz] = record.origin, inv = 1 / record.step, J = nz, I = ny * nz;
  // Moves the point at p[i..] to out[o..].
  function point(p, i, out, o) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    const u = Math.min(Math.max((Math.abs(x) - ox) * inv, 0), nx - 1), v = Math.min(Math.max((y - oy) * inv, 0), ny - 1), w = Math.min(Math.max((z - oz) * inv, 0), nz - 1);
    const a0 = Math.min(u | 0, nx - 2), b0 = Math.min(v | 0, ny - 2), c0 = Math.min(w | 0, nz - 2), a = u - a0, b = v - b0, c = w - c0;
    const at = (a0 * ny + b0) * nz + c0;
    for (let d = 0; d < 3; d++) {
      const g = at + d * count;
      const lo = (grid[g] * (1 - c) + grid[g + 1] * c) * (1 - b) + (grid[g + J] * (1 - c) + grid[g + J + 1] * c) * b;
      const hi = (grid[g + I] * (1 - c) + grid[g + I + 1] * c) * (1 - b) + (grid[g + I + J] * (1 - c) + grid[g + I + J + 1] * c) * b;
      const shift = lo * (1 - a) + hi * a;
      out[o + d] = p[i + d] + (d === 0 && x < 0 ? -shift : shift);
    }
  }
  // The same grid as RGBA texels, x fastest, for the shaders.
  function texels() {
    const out = new Float32Array(count * 4);
    for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) {
      const to = ((z * ny + y) * nx + x) * 4, from = (x * ny + y) * nz + z;
      for (let d = 0; d < 3; d++) out[to + d] = grid[from + d * count];
    }
    return out;
  }
  return {point, texels, size: [nx, ny, nz], origin: record.origin, step: record.step};
}

// Where each part sits in the female figure, kept beside where it sits in the male one.
export function measureFigures(parts, warp) {
  const at = [0, 0, 0];
  for (const p of parts) {
    const female = {min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity]};
    const steps = [0, 0.25, 0.5, 0.75, 1];
    for (const a of steps) for (const b of steps) for (const c of steps) {
      const t = [a, b, c].map((s, k) => p.min[k] + (p.max[k] - p.min[k]) * s);
      warp.point(t, 0, at, 0);
      for (let k = 0; k < 3; k++) { female.min[k] = Math.min(female.min[k], at[k]); female.max[k] = Math.max(female.max[k], at[k]); }
    }
    female.centroid = [0, 0, 0];
    warp.point(p.centroid, 0, female.centroid, 0);
    p.figure = {male: {min: p.min, max: p.max, centroid: p.centroid}, female};
  }
}
