// 3D stick-figure skeleton. Poses are joint angles in the dancer's own body frame; the figure is
// posed by forward kinematics, turned by its yaw, placed on the floor and projected through an
// orbiting camera, so turnout, pointed feet, straight knees and the true direction of a leg en l'air
// are visible from any angle.
//
// Body frame: +X = dancer's left, +Y = up, +Z = dancer's front. Side sign σ: l1/a1 are the dancer's
// RIGHT limbs (σ = -1, screen left when facing the viewer), l2/a2 the LEFT limbs (σ = +1).

export type LimbId = 'a1' | 'a2' | 'l1' | 'l2'
export type LegId = 'l1' | 'l2'
export type Foot = number | 'toe' // ankle angle: 0 = pointed (foot continues the shin), 90 = flat; 'toe' = solved so the toe rests on the floor

// Leg: [azimuth, elevation, knee, turnout, foot]
//   azimuth: direction of the thigh around the hip, 0 = devant, 90 = the leg's own side (à la seconde), 180 = derrière, -90 = across the body
//   elevation: 0 = straight down, 90 = horizontal, >90 above
//   knee: flexion, 0 = straight
//   turnout: rotation of the thigh about its own axis, 0 = parallel (kneecap forward), 90 = fully turned out (kneecap to the side)
export type LegP = [az: number, el: number, knee: number, turnout: number, foot: Foot]
// Arm: [azimuth, elevation, elbow, rotation]
//   azimuth 0 = forward, 90 = to the side, 180 = back; elevation 0 = hanging, 90 = horizontal, 180 = straight up
//   elbow: flexion 0 = straight; rotation: of the upper arm, 0 = elbow crease forward, -90 = crease inward (forearm folds toward the midline), 90 = outward
export type ArmP = [az: number, el: number, elbow: number, rot: number]

export interface Pose {
  yaw: number // facing: 0 = toward the viewer (camera 0), 90 = toward screen right
  pitch?: number // torso lean forward (+) / back (-)
  roll?: number // torso lean toward the dancer's left (+) / right (-)
  lift?: number // whole figure off the floor (relevé, jumps)
  dx?: number // slide of the supporting foot since the previous key, world units (+ = screen right at camera 0)
  support?: LegId // supporting leg from this key on
  l1: LegP; l2: LegP; a1: ArmP; a2: ArmP
}

export interface Key { at: number; pose: Pose }
export interface Move {
  id: string
  secondsPerCount: number
  support: LegId
  working: LimbId[]
  cx: number // world x of the pelvis in the first key (120 = centre of the stage)
  prepCounts: number
  camera?: number // default camera orbit in degrees (0 = from the front of the stage); the player may override
  keys: Key[]
}

export const VIEW_W = 240
export const VIEW_H = 230
export const FLOOR_Y = 214
export const TILT = 14 // camera looks down by this many degrees so depth shows as height on the floor

const TORSO = 50, NECK = 10, HEAD_R = 10
const UPPER_ARM = 30, FOREARM = 27, HAND = 8
const THIGH = 46, SHIN = 44, FOOT = 15
const SHOULDER_HALF = 15, HIP_HALF = 9, ANKLE_H = 4
export const SIZES = { HEAD_R, SHOULDER_HALF, HIP_HALF }

export type V = [number, number, number]
const rad = (d: number) => (d * Math.PI) / 180
const add = (a: V, b: V, s = 1): V => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: V): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
// Rodrigues rotation of v about the unit axis u by deg degrees.
const rot = (v: V, u: V, deg: number): V => {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), d = dot(u, v)
  const uxv = cross(u, v)
  return [v[0] * c + uxv[0] * s + u[0] * d * (1 - c), v[1] * c + uxv[1] * s + u[1] * d * (1 - c), v[2] * c + uxv[2] * s + u[2] * d * (1 - c)]
}
const X: V = [1, 0, 0], Y: V = [0, 1, 0], Z: V = [0, 0, 1], DOWN: V = [0, -1, 0]

// Horizontal direction for an azimuth on the given side.
const horiz = (az: number, sigma: number): V => [sigma * Math.sin(rad(az)), 0, Math.cos(rad(az))]

interface LegFK { hip: V; knee: V; ankle: V; toe: V; shin: V; kc2: V } // kc2 = dorsal direction at the ankle
function legFK(hip: V, [az, el, knee, turnout, foot]: LegP, sigma: number, footAngle: number): LegFK {
  void foot
  const h = horiz(az, sigma)
  let thigh: V = DOWN
  let kc: V = rot(Z, Y, sigma * turnout) // kneecap direction before raising
  if (el !== 0) {
    const u = norm(cross(DOWN, h))
    thigh = rot(DOWN, u, el); kc = rot(kc, u, el)
  }
  const c = Math.cos(rad(knee)), s = Math.sin(rad(knee))
  const shin: V = add(mul(thigh, c), kc, -s) // flexion folds the shin toward the back of the thigh
  const kc2: V = add(mul(kc, c), thigh, s)
  const kneeP = add(hip, thigh, THIGH)
  const ankle = add(kneeP, shin, SHIN)
  const fc = Math.cos(rad(footAngle)), fs = Math.sin(rad(footAngle))
  const footDir: V = add(mul(shin, fc), kc2, fs)
  return { hip, knee: kneeP, ankle, toe: add(ankle, footDir, FOOT), shin, kc2 }
}
function armFK(sh: V, [az, el, elbow, rotation]: ArmP, sigma: number): V[] {
  const h = horiz(az, sigma)
  let upper: V = DOWN
  let ant: V = rot(Z, Y, sigma * rotation) // elbow-crease direction before raising
  if (el !== 0) {
    const u = norm(cross(DOWN, h))
    upper = rot(DOWN, u, el); ant = rot(ant, u, el)
  }
  const c = Math.cos(rad(elbow)), s = Math.sin(rad(elbow))
  const fore: V = add(mul(upper, c), ant, s)
  const ant2: V = add(mul(ant, c), upper, -s)
  const hc = Math.cos(rad(18)), hs = Math.sin(rad(18))
  const handDir: V = add(mul(fore, hc), ant2, hs)
  const elbowP = add(sh, upper, UPPER_ARM)
  const wrist = add(elbowP, fore, FOREARM)
  return [sh, elbowP, wrist, add(wrist, handDir, HAND)]
}

// Solve the ankle angle so the toe touches the floor (y = 0 in the pelvis frame shifted by the support height);
// the floor is at the supporting ankle's height minus ANKLE_H. Falls back to pointed when out of reach.
function solveToe(hip: V, leg: LegP, sigma: number, floorY: number): number {
  const probe = legFK(hip, leg, sigma, 0)
  const a = FOOT * probe.shin[1], b = FOOT * probe.kc2[1], target = floorY - probe.ankle[1]
  const r = Math.hypot(a, b)
  if (r < 1e-6 || Math.abs(target) > r) return 0
  const base = Math.atan2(b, a), d = Math.acos(target / r)
  const cands = [base + d, base - d].map((x) => (((x * 180) / Math.PI + 540) % 360) - 180)
  const ok = cands.filter((x) => x >= -10 && x <= 120)
  return ok.length ? ok.reduce((p, q) => (Math.abs(q) < Math.abs(p) ? q : p)) : 0
}

export interface Body { // body-frame joint positions (pelvis at origin, before yaw)
  pelvis: V; neck: V; head: V; sh1: V; sh2: V; hip1: V; hip2: V
  arm1: V[]; arm2: V[]; leg1: V[]; leg2: V[]
  foot1: number; foot2: number
}
export function bodyFK(pose: Pose, sup: LegId): Body {
  const pelvis: V = [0, 0, 0]
  let spine: V = rot(Y, X, pose.pitch ?? 0)
  spine = rot(spine, Z, -(pose.roll ?? 0))
  let across: V = rot(X, X, pose.pitch ?? 0); across = rot(across, Z, -(pose.roll ?? 0))
  const neck = add(pelvis, spine, TORSO)
  const head = add(neck, spine, NECK + HEAD_R)
  const sh1 = add(neck, across, -SHOULDER_HALF), sh2 = add(neck, across, SHOULDER_HALF)
  const hip1: V = [-HIP_HALF, 0, 0], hip2: V = [HIP_HALF, 0, 0]
  // The floor sits ANKLE_H below the supporting ankle (with its own foot angle, never 'toe'-solved).
  const supLeg = sup === 'l1' ? pose.l1 : pose.l2
  const supFoot = typeof supLeg[4] === 'number' ? supLeg[4] : 90
  const supAnkle = legFK(sup === 'l1' ? hip1 : hip2, supLeg, sup === 'l1' ? -1 : 1, supFoot).ankle
  const floorY = supAnkle[1] - ANKLE_H - (pose.lift ?? 0)
  const f1 = pose.l1[4] === 'toe' ? solveToe(hip1, pose.l1, -1, floorY) : pose.l1[4]
  const f2 = pose.l2[4] === 'toe' ? solveToe(hip2, pose.l2, 1, floorY) : pose.l2[4]
  const L1 = legFK(hip1, pose.l1, -1, f1), L2 = legFK(hip2, pose.l2, 1, f2)
  return {
    pelvis, neck, head, sh1, sh2, hip1, hip2,
    arm1: armFK(sh1, pose.a1, -1), arm2: armFK(sh2, pose.a2, 1),
    leg1: [L1.hip, L1.knee, L1.ankle, L1.toe], leg2: [L2.hip, L2.knee, L2.ankle, L2.toe],
    foot1: f1, foot2: f2,
  }
}

const yawV = (v: V, yaw: number): V => rot(v, Y, yaw)
const ankleWorldX = (pose: Pose, leg: LegId, sup: LegId): number => {
  const b = bodyFK(pose, sup)
  return yawV((leg === 'l1' ? b.leg1 : b.leg2)[2], pose.yaw)[0]
}

export interface Placed extends Pose { px: number; sup: LegId }
type ResolvedKey = Key & { px: number; sup: LegId; toes: [boolean, boolean] }

// Pin the supporting foot across keys (plus explicit dx), resolve 'toe' feet to angles for blending.
export function resolveKeys(move: Move): Move & { keys: ResolvedKey[] } {
  let px = move.cx - VIEW_W / 2
  let prev: { pose: Pose; sup: LegId } | null = null
  const keys: ResolvedKey[] = move.keys.map(({ at, pose }, i) => {
    const sup = pose.support ?? (i > 0 ? (move.keys[i - 1].pose.support ?? move.support) : move.support)
    const supHere = pose.support ?? sup
    if (prev) px += (pose.lift ?? 0) > 0 ? (pose.dx ?? 0) : ankleWorldX(prev.pose, supHere, prev.sup) - ankleWorldX(pose, supHere, supHere) + (pose.dx ?? 0)
    const b = bodyFK(pose, supHere)
    prev = { pose, sup: supHere }
    return {
      at, pose: { ...pose, l1: [pose.l1[0], pose.l1[1], pose.l1[2], pose.l1[3], b.foot1], l2: [pose.l2[0], pose.l2[1], pose.l2[2], pose.l2[3], b.foot2], support: supHere },
      px, sup: supHere, toes: [pose.l1[4] === 'toe', pose.l2[4] === 'toe'],
    }
  })
  for (let i = 1; i < keys.length; i++) if (!move.keys[i].pose.support) keys[i].sup = keys[i - 1].sup
  return { ...move, keys }
}

const ease = (u: number) => u * u * (3 - 2 * u)
const lerp = (a: number, b: number, u: number) => a + (b - a) * u

export function poseAt(move: Move, beat: number): Placed {
  const k = move.keys as ResolvedKey[]
  const place = (K: ResolvedKey): Placed => ({ ...K.pose, px: K.px, sup: K.sup })
  if (beat <= k[0].at) return place(k[0])
  if (beat >= k[k.length - 1].at) return place(k[k.length - 1])
  let i = 0
  while (k[i + 1].at < beat) i++
  const A = k[i], B = k[i + 1]
  const u = ease((beat - A.at) / (B.at - A.at))
  const leg = (a: LegP, b: LegP, ta: boolean, tb: boolean): LegP =>
    [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u), ta && tb ? 'toe' : lerp(a[4] as number, b[4] as number, u)]
  const arm = (a: ArmP, b: ArmP): ArmP => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)]
  return {
    yaw: lerp(A.pose.yaw, B.pose.yaw, u), pitch: lerp(A.pose.pitch ?? 0, B.pose.pitch ?? 0, u), roll: lerp(A.pose.roll ?? 0, B.pose.roll ?? 0, u),
    lift: lerp(A.pose.lift ?? 0, B.pose.lift ?? 0, u),
    l1: leg(A.pose.l1, B.pose.l1, A.toes[0], B.toes[0]), l2: leg(A.pose.l2, B.pose.l2, A.toes[1], B.toes[1]),
    a1: arm(A.pose.a1, B.pose.a1), a2: arm(A.pose.a2, B.pose.a2),
    px: lerp(A.px, B.px, u), sup: B.sup,
  }
}

export const totalCounts = (m: Move) => m.keys[m.keys.length - 1].at

// ---------- projection ----------
export interface Pt { x: number; y: number }
export interface Seg { id: LimbId | 'torso' | 'girdle'; pts: Pt[]; pz: number[]; z: number }
export interface Scene {
  segs: Seg[]; head: { x: number; y: number; r: number; z: number }; ground: Pt; zRange: [number, number]
  forward: { x: number; z: number } // the dancer's facing direction on screen (x) and toward the camera (z)
}

// Camera orbit in degrees: 0 looks at the stage from the front, 90 from stage left (screen right).
export function scene(p: Placed, camera: number): Scene {
  const b = bodyFK(p, p.sup)
  const supAnkleY = (p.sup === 'l1' ? b.leg1 : b.leg2)[2][1]
  const lift = ANKLE_H + (p.lift ?? 0) - supAnkleY // raise the pelvis so the supporting ankle sits on the floor
  const toWorld = (v: V): V => { const r = yawV(v, p.yaw); return [r[0] + p.px, r[1] + lift, r[2]] }
  const ct = Math.cos(rad(TILT)), st = Math.sin(rad(TILT))
  // Depth for ordering and shading is taken before the tilt, so a low point is not mistaken for a far one.
  const proj = (w: V): [Pt, number] => {
    const r = rot(w, Y, -camera)
    const y = r[1] * ct - r[2] * st
    return [{ x: VIEW_W / 2 + r[0], y: FLOOR_Y - y }, r[2]]
  }
  const seg = (id: Seg['id'], pts: V[]): Seg => {
    const P = pts.map((v) => proj(toWorld(v)))
    return { id, pts: P.map((x) => x[0]), pz: P.map((x) => x[1]), z: P.reduce((s, x) => s + x[1], 0) / P.length }
  }
  const fwd = rot(rot(Z, Y, p.yaw), Y, -camera)
  const segs: Seg[] = [
    seg('torso', [b.pelvis, b.neck]), seg('girdle', [b.sh1, b.sh2]), seg('girdle', [b.hip1, b.hip2]),
    seg('a1', b.arm1), seg('a2', b.arm2), seg('l1', b.leg1), seg('l2', b.leg2),
  ]
  const [hp, hz] = proj(toWorld(b.head))
  const [gp] = proj([p.px, 0, 0])
  const zs = segs.map((s) => s.z)
  return { segs, head: { x: hp.x, y: hp.y, r: HEAD_R, z: hz }, ground: gp, zRange: [Math.min(...zs), Math.max(...zs)], forward: { x: fwd[0], z: fwd[2] } }
}

export const defaultCamera = (m: Move) => m.camera ?? 30
