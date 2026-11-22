// Turns a projected scene into filled shapes: a dancer silhouette with a bun, shaped torso, tapered limbs,
// hands and pointed feet. Shared by the SVG renderer (web) and the Canvas renderer (mini program).
import type { LimbId, Pt, Scene } from './skeleton'

export type Shape =
  | { kind: 'poly'; pts: Pt[]; fill: string; z: number; outline?: boolean }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; rot: number; fill: string; z: number; outline?: boolean }
export interface Theme { ink: string; accent: string; stage: string }

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
// Mix a colour toward the stage colour; far limbs are drawn lighter instead of translucent.
const mix = (a: string, b: string, t: number) => '#' + hex(a).map((x, i) => Math.round(x + (hex(b)[i] - x) * t).toString(16).padStart(2, '0')).join('')

const taper = (a: Pt, b: Pt, wa: number, wb: number): Pt[] => {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L
  return [{ x: a.x + nx * wa, y: a.y + ny * wa }, { x: b.x + nx * wb, y: b.y + ny * wb }, { x: b.x - nx * wb, y: b.y - ny * wb }, { x: a.x - nx * wa, y: a.y - ny * wa }]
}
const dot = (c: Pt, r: number, fill: string, z: number): Shape => ({ kind: 'ellipse', cx: c.x, cy: c.y, rx: r, ry: r, rot: 0, fill, z })

export function shapesOf(s: Scene, working: LimbId[], th: Theme): Shape[] {
  // Only parts behind the torso get lighter (up to 55% at 30 units behind); nothing in front is washed out.
  const zTorso = s.segs.find((g) => g.id === 'torso')!.z
  const shade = (base: string, z: number) => mix(base, th.stage, 0.55 * Math.min(1, Math.max(0, (zTorso - z) / 30)))
  const by = Object.fromEntries(s.segs.map((g) => [g.id === 'girdle' ? (g.pts[0].y < s.head.y + 60 ? 'sh' : 'hip') : g.id, g])) as Record<string, (typeof s.segs)[number]>
  // the two girdles come in order: shoulders then hips
  const girdles = s.segs.filter((g) => g.id === 'girdle'); by.sh = girdles[0]; by.hip = girdles[1]
  const out: Shape[] = []

  // limbs: tapered segments with round joints
  for (const id of ['a1', 'a2', 'l1', 'l2'] as LimbId[]) {
    const g = by[id]; const leg = id[0] === 'l'
    const base = leg && working.includes(id) ? th.accent : th.ink
    const [p0, p1, p2, p3] = g.pts; const [z0, z1, z2, z3] = g.pz
    const w = leg ? [5.6, 4.2, 3.0] : [3.8, 3.0, 2.2]
    out.push({ kind: 'poly', pts: taper(p0, p1, w[0], w[1]), fill: shade(base, (z0 + z1) / 2), z: (z0 + z1) / 2, outline: true })
    out.push(dot(p1, w[1], shade(base, z1), z1 + 0.01))
    out.push({ kind: 'poly', pts: taper(p1, p2, w[1], w[2]), fill: shade(base, (z1 + z2) / 2), z: (z1 + z2) / 2, outline: true })
    out.push(dot(p2, w[2], shade(base, z2), z2 + 0.01))
    if (leg) {
      // pointed foot: a wedge from the ankle to the toe, with a small heel
      const dx = p3.x - p2.x, dy = p3.y - p2.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L
      out.push({ kind: 'poly', pts: [{ x: p2.x + nx * 3, y: p2.y + ny * 3 }, { x: p2.x - dx / L * 2 + nx * 2.4, y: p2.y - dy / L * 2 + ny * 2.4 }, { x: p2.x - dx / L * 2 - nx * 2.4, y: p2.y - dy / L * 2 - ny * 2.4 }, { x: p2.x - nx * 3, y: p2.y - ny * 3 }, { x: p3.x, y: p3.y }], fill: shade(base, (z2 + z3) / 2), z: (z2 + z3) / 2 + 0.02, outline: true })
    } else {
      out.push({ kind: 'poly', pts: taper(p2, p3, 2.2, 1.5), fill: shade(base, (z2 + z3) / 2), z: (z2 + z3) / 2 + 0.02, outline: true })
      out.push(dot(p3, 1.6, shade(base, z3), z3 + 0.03))
    }
  }

  // torso: shoulders, a waist, hips. Built around the spine axis so it keeps a chest/back thickness
  // when the shoulders are seen edge-on (side view).
  const sh = by.sh, hip = by.hip, torso = by.torso
  const [s1, s2] = sh.pts, [h1, h2] = hip.pts, [pelvis, neck] = torso.pts
  const ax = { x: neck.x - pelvis.x, y: neck.y - pelvis.y }; const aL = Math.hypot(ax.x, ax.y) || 1
  const n = { x: -ax.y / aL, y: ax.x / aL } // perpendicular to the spine on screen
  const half = (p: Pt, q: Pt, min: number) => Math.max(Math.abs((q.x - p.x) * n.x + (q.y - p.y) * n.y) / 2, min)
  const hs = half(s1, s2, 5.5) + 3, hh = half(h1, h2, 5) + 2.5, hw = Math.min(hs, hh) * 0.78
  const at = (c: Pt, k: number): Pt => ({ x: c.x + n.x * k, y: c.y + n.y * k })
  const waist = { x: pelvis.x + ax.x * 0.5, y: pelvis.y + ax.y * 0.5 }
  const zt = torso.z
  out.push({ kind: 'poly', pts: [at(neck, -hs), at(neck, hs), at(waist, hw), at(pelvis, hh), { x: pelvis.x - ax.x / aL * 4, y: pelvis.y - ax.y / aL * 4 }, at(pelvis, -hh), at(waist, -hw)], fill: th.ink, z: zt, outline: true })
  out.push(dot(at(neck, -hs + 1), 3.2, th.ink, sh.pz[0])); out.push(dot(at(neck, hs - 1), 3.2, th.ink, sh.pz[1]))
  // neck and head with a bun on the far side of the face
  const up = { x: ax.x / aL, y: ax.y / aL }
  const headB = { x: s.head.x - up.x * s.head.r * 0.85, y: s.head.y - up.y * s.head.r * 0.85 }
  out.push({ kind: 'poly', pts: taper(neck, headB, 3.6, 3.2), fill: th.ink, z: zt + 0.05 })
  const tilt = Math.atan2(up.x, -up.y) * 180 / Math.PI
  out.push({ kind: 'ellipse', cx: s.head.x, cy: s.head.y, rx: s.head.r * 0.92, ry: s.head.r * 1.06, rot: tilt, fill: th.ink, z: s.head.z, outline: true })
  const bun = { x: s.head.x - s.forward.x * 7.5 + up.x * 4.5, y: s.head.y + up.y * 4.5 }
  out.push(dot(bun, 3.8, th.ink, s.head.z - s.forward.z * 6))

  return out.sort((a, b) => a.z - b.z)
}
