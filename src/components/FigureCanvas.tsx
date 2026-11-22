import { useEffect, useMemo, useRef, useState } from 'react'
import Taro from '@tarojs/taro'
import { Canvas, Slider, Text, View } from '@tarojs/components'
import { FLOOR_Y, TILT, VIEW_H, VIEW_W, defaultCamera, poseAt, resolveKeys, scene, totalCounts } from '../lib/skeleton'
import type { Move, Scene } from '../lib/skeleton'
import { shapesOf } from '../lib/shapes'
import { UI } from '../lib/i18n'
import type { Lang } from '../lib/types'

const SPEEDS = [0.25, 0.5, 1]
const VIEWS = [{ key: 'viewFront', deg: 0 }, { key: 'viewQuarter', deg: 30 }, { key: 'viewSide', deg: 90 }]
const INK = '#1E2130', ACCENT = '#8C3F62', LINE = '#E3E1EA', STAGE = '#F1EFF4'

// Paints the dancer silhouette (shared shape model) onto a 2D canvas.
function draw(ctx: any, s: Scene, move: Move, w: number, h: number) {
  const k = Math.min(w / VIEW_W, h / VIEW_H)
  const ox = (w - VIEW_W * k) / 2, oy = (h - VIEW_H * k) / 2
  const P = (p: { x: number; y: number }) => [ox + p.x * k, oy + p.y * k] as const
  ctx.fillStyle = STAGE; ctx.fillRect(0, 0, w, h)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.globalAlpha = 1; ctx.strokeStyle = LINE; ctx.lineWidth = 2 * k
  ctx.beginPath(); ctx.moveTo(...P({ x: 8, y: FLOOR_Y })); ctx.lineTo(...P({ x: VIEW_W - 8, y: FLOOR_Y })); ctx.stroke()
  const [gx, gy] = P(s.ground)
  ctx.fillStyle = LINE; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(gx, gy, 22 * k, 22 * k * Math.sin((TILT * Math.PI) / 180), 0, 0, Math.PI * 2); ctx.fill()
  ctx.globalAlpha = 1; ctx.lineWidth = 0.9 * k; ctx.strokeStyle = STAGE
  for (const sh of shapesOf(s, move.working, { ink: INK, accent: ACCENT, stage: STAGE })) {
    ctx.fillStyle = sh.fill
    ctx.beginPath()
    if (sh.kind === 'poly') sh.pts.forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) })
    else { const [x, y] = P({ x: sh.cx, y: sh.cy }); ctx.ellipse(x, y, sh.rx * k, sh.ry * k, (sh.rot * Math.PI) / 180, 0, Math.PI * 2) }
    ctx.closePath(); ctx.fill(); if (sh.outline) ctx.stroke()
  }
}

export function FigureCanvas({ move: raw, lang }: { move: Move; lang: Lang }) {
  const move = useMemo(() => resolveKeys(raw), [raw])
  const total = totalCounts(move)
  const [beat, setBeat] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(0.5)
  const [camera, setCamera] = useState(() => defaultCamera(raw))
  const canvas = useRef<any>(null)
  const ctxRef = useRef<any>(null)
  const size = useRef({ w: 0, h: 0 })
  const beatRef = useRef(0)
  const camRef = useRef(camera)
  const last = useRef<number | null>(null)
  const drag = useRef<{ x: number; cam: number } | null>(null)
  const id = `fig-${raw.id}`
  camRef.current = camera

  useEffect(() => {
    const t = setTimeout(() => {
      Taro.createSelectorQuery().select(`#${id}`).fields({ node: true, size: true }).exec((res) => {
        const r = res?.[0]; if (!r?.node) return
        const dpr = Taro.getSystemInfoSync().pixelRatio || 2
        r.node.width = r.width * dpr; r.node.height = r.height * dpr
        const c = r.node.getContext('2d'); c.scale(dpr, dpr)
        canvas.current = r.node; ctxRef.current = c; size.current = { w: r.width, h: r.height }
        render(beatRef.current)
      })
    }, 50)
    return () => clearTimeout(t)
  }, [id])

  const render = (b: number) => {
    if (!ctxRef.current) return
    draw(ctxRef.current, scene(poseAt(move, b), camRef.current), move, size.current.w, size.current.h)
  }

  useEffect(() => { beatRef.current = 0; setBeat(0); last.current = null; setCamera(defaultCamera(raw)); render(0) }, [raw])
  useEffect(() => { render(beatRef.current) }, [camera])

  useEffect(() => {
    if (!playing || !canvas.current) { last.current = null; return }
    let alive = true
    const tick = (now: number) => {
      if (!alive) return
      if (last.current != null) {
        const dt = (now - last.current) / 1000
        beatRef.current = (beatRef.current + (dt * speed) / move.secondsPerCount) % total
        setBeat(beatRef.current); render(beatRef.current)
      }
      last.current = now
      canvas.current.requestAnimationFrame(tick)
    }
    canvas.current.requestAnimationFrame(tick)
    return () => { alive = false }
  }, [playing, speed, move, total, canvas.current])

  const n = Math.floor(beat)
  const count = n < move.prepCounts ? UI.prep[lang] : String(((n - move.prepCounts) % 8) + 1)
  const norm = ((Math.round(camera) % 360) + 360) % 360

  return (
    <View className="player">
      <View className="stage">
        <Canvas type="2d" id={id} canvasId={id} className="figure"
          onTouchStart={(e) => { const t = e.touches[0] as unknown as { x: number }; drag.current = { x: t.x, cam: camRef.current } }}
          onTouchMove={(e) => { if (!drag.current) return; const t = e.touches[0] as unknown as { x: number }; setCamera(drag.current.cam + (t.x - drag.current.x) * 0.8) }}
          onTouchEnd={() => { drag.current = null }} />
        <View className={n < move.prepCounts ? 'count prep' : 'count'}><Text className="count-lbl">{UI.count[lang]}</Text>{count}</View>
        <Text className="view-tag">{norm}° · {UI.dragHint[lang]}</Text>
      </View>
      <Slider className="scrub" min={0} max={total} step={0.05} value={beat} activeColor={ACCENT} blockSize={18}
        onChanging={(e) => { setPlaying(false); beatRef.current = e.detail.value; setBeat(e.detail.value); render(e.detail.value) }} />
      <View className="controls">
        <View className="play" onClick={() => setPlaying((p) => !p)}>{playing ? '❚❚ ' + UI.pause[lang] : '▶ ' + UI.play[lang]}</View>
        <View className="speeds">
          {SPEEDS.map((s) => <View key={s} className={s === speed ? 'chip on' : 'chip'} onClick={() => setSpeed(s)}>{s}×</View>)}
        </View>
      </View>
      <View className="controls">
        <View className="speeds">
          {VIEWS.map((v) => <View key={v.key} className={Math.abs(norm - v.deg) < 1 ? 'chip on' : 'chip'} onClick={() => setCamera(v.deg)}>{UI[v.key][lang]}</View>)}
          <View className="chip" onClick={() => setCamera(defaultCamera(raw))}>{UI.viewReset[lang]}</View>
        </View>
      </View>
      {move.working.length > 0 && (
        <View className="legend">
          <Text><Text className="sw working" />{UI.working[lang]}</Text>
          <Text><Text className="sw" />{UI.support[lang]}</Text>
        </View>
      )}
    </View>
  )
}
