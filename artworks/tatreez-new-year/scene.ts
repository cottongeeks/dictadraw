import paper from 'paper'
import { gradient, type Artwork, type Random } from '../../src/index.ts'

// A counted cross-stitch chart. Motifs are rasterized onto one grid of stitches,
// and every cell set left of the center column also sets its mirror image, so
// the whole card is left-right symmetric except the lettering. Coordinates are
// in stitches, with each stitch centered on whole numbers.

type Pt = [number, number]
type Thread = 'red' | 'green' | 'gold' | 'cream'
type Ink = Thread | null

const S = 6
const COLS = 257
const ROWS = 171
const MID = 128
const W = COLS * S
// 3:2, a 6 × 4 inch postcard; the stitch grid sits centered on the linen.
const H = (W * 2) / 3
const OY = (H - ROWS * S) / 2

// Sampled from the reference: deep crimson, near-black forest green, and
// burnished gold. The top leg is a shade lighter than the bottom one, and a
// bright sheen runs along it, as on mercerized cotton.
const threads: Record<Thread, { under: string[]; over: string[]; shadow: string; sheen: string }> = {
  red: { under: ['#5e0203', '#6a0304'], over: ['#82040a', '#8f070b', '#780306'], shadow: '#2a0000', sheen: '#d0402f' },
  green: { under: ['#0b1906', '#0f1f08'], over: ['#17300c', '#1c3a10', '#14290a'], shadow: '#020600', sheen: '#5e7d3a' },
  gold: { under: ['#875204', '#935a06'], over: ['#b0700e', '#be7e16', '#a8690a'], shadow: '#4d2e00', sheen: '#f2c873' },
  // Only for the pale cross through the rosette.
  cream: { under: ['#e3cda6', '#dcc59c'], over: ['#f6e8cc', '#f2e2c2'], shadow: '#7d6544', sheen: '#fffaf0' },
}
const linen = { holes: '#c4a57c', weft: '#efdec2', warp: '#f2e3c9', sheen: '#fdf7ec' }

// ---- The chart --------------------------------------------------------------

const cells = new Map<number, { thread: Thread; motif: string }>()
const layers: { name: string; motifs: string[] }[] = []
let motif = ''
let mirror = true

function begin(layer: string, name: string, mirrored = true) {
  let entry = layers.find((l) => l.name === layer)
  if (!entry) layers.push((entry = { name: layer, motifs: [] }))
  if (!entry.motifs.includes(name)) entry.motifs.push(name)
  motif = name
  mirror = mirrored
}

function put(c: number, r: number, ink: Ink) {
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return
  const key = r * COLS + c
  if (ink) cells.set(key, { thread: ink, motif })
  else cells.delete(key)
}

function set(c: number, r: number, ink: Ink) {
  c = Math.round(c)
  r = Math.round(r)
  put(c, r, ink)
  if (mirror) put(2 * MID - c, r, ink)
}

const has = (c: number, r: number) => cells.has(r * COLS + c)

/** Sets every cell in the box whose center passes `test`, and returns them. */
function region(box: [number, number, number, number], test: (c: number, r: number) => boolean, ink: Ink): Pt[] {
  const out: Pt[] = []
  for (let r = Math.ceil(box[1]); r <= Math.floor(box[3]); r++)
    for (let c = Math.ceil(box[0]); c <= Math.floor(box[2]); c++) if (test(c, r)) out.push([c, r])
  for (const [c, r] of out) set(c, r, ink)
  return out
}

const rect = (c0: number, r0: number, c1: number, r1: number, ink: Ink) => region([c0, r0, c1, r1], () => true, ink)

function box(c0: number, r0: number, c1: number, r1: number, ink: Ink) {
  rect(c0, r0, c1, r1, null)
  rect(c0, r0, c1, r0, ink)
  rect(c0, r1, c1, r1, ink)
  rect(c0, r0, c0, r1, ink)
  // A box that ends on the mirror axis gets its right side from the mirror.
  if (c1 !== MID || !mirror) rect(c1, r0, c1, r1, ink)
}

/** Fills polygons with the even-odd rule, so a second ring cuts a hole. */
function poly(rings: Pt[][], ink: Ink): Pt[] {
  const all = rings.flat()
  const xs = all.map((p) => p[0])
  const ys = all.map((p) => p[1])
  const inside = (x: number, y: number) => {
    let odd = false
    for (const ring of rings)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i]!
        const [xj, yj] = ring[j]!
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd
      }
    return odd
  }
  return region([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], inside, ink)
}

function segmentDistance([x, y]: Pt, [ax, ay]: Pt, [bx, by]: Pt) {
  const dx = bx - ax
  const dy = by - ay
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(x - ax - t * dx, y - ay - t * dy)
}

/** A stitched line along points, `width` stitches wide. */
function line(points: Pt[], ink: Ink, width = 1) {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const h = width / 2 + 0.01
  return region(
    [Math.min(...xs) - h, Math.min(...ys) - h, Math.max(...xs) + h, Math.max(...ys) + h],
    (c, r) => points.slice(1).some((p, i) => segmentDistance([c, r], points[i]!, p) <= h),
    ink,
  )
}

const disc = (cx: number, cy: number, radius: number, ink: Ink) =>
  region([cx - radius, cy - radius, cx + radius, cy + radius], (c, r) => Math.hypot(c - cx, r - cy) <= radius, ink)

/** The eight-pointed star of tatreez: points on the axes and diagonals. */
function star8(cx: number, cy: number, outer: number, inner: number, ink: Ink) {
  const ring: Pt[] = Array.from({ length: 16 }, (_, k) => {
    const a = (k * Math.PI) / 8
    const radius = k % 2 ? inner : outer
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)]
  })
  return poly([ring], ink)
}

/** A small gold sparkle: four long arms and four short diagonal ones. */
function sparkle(cx: number, cy: number, arm: number) {
  line([[cx - arm, cy], [cx + arm, cy]], 'gold')
  line([[cx, cy - arm], [cx, cy + arm]], 'gold')
  const d = Math.round(arm * 0.6)
  line([[cx - d, cy - d], [cx + d, cy + d]], 'gold')
  line([[cx - d, cy + d], [cx + d, cy - d]], 'gold')
}

/** A pointed leaf from its base, `angle` in degrees clockwise from right. */
function leaf([bx, by]: Pt, angle: number, length: number, width: number, ink: Ink) {
  const a = (angle * Math.PI) / 180
  const d: Pt = [Math.cos(a), Math.sin(a)]
  const n: Pt = [-d[1], d[0]]
  const at = (t: number, s: number): Pt => [bx + d[0] * length * t + n[0] * s, by + d[1] * length * t + n[1] * s]
  // An almond, widest just below the middle, pointed at the tip.
  const ts = Array.from({ length: 13 }, (_, k) => k / 12)
  const half = (t: number) => (width / 2) * Math.sin(Math.PI * t ** 0.85) ** 0.9
  return poly([[...ts.map((t) => at(t, half(t))), ...ts.reverse().map((t) => at(t, -half(t)))]], ink)
}

/** A round gold fruit, its center and four inner stitches left open. */
function berry(cx: number, cy: number) {
  disc(cx, cy, 2.9, 'gold')
  for (const [dc, dr] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as Pt[]) set(cx + dc, cy + dr, null)
}

function bezier(p0: Pt, p1: Pt, p2: Pt, count: number): Pt[] {
  return Array.from({ length: count + 1 }, (_, k) => {
    const t = k / count
    const u = 1 - t
    return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]
  })
}

/** An arched opening: `width` stitches wide (odd), its top corners cut off. */
function arch(center: number, width: number, top: number, bottom: number, ink: Ink) {
  const half = (width - 1) / 2
  // Wide arches step in twice, so they read round rather than square.
  const steps = width >= 7 ? [2, 1] : [1]
  steps.forEach((inset, row) => rect(center - half + inset, top + row, center + half - inset, top + row, ink))
  rect(center - half, top + steps.length, center + half, bottom, ink)
}

const mod = (a: number, n: number) => ((a % n) + n) % n

// ---- Lettering --------------------------------------------------------------

// Slab-serif capitals, 14 stitches tall, as [width, strokes]. A stroke is a box
// of stitches [c0, r0, c1, r1], a centerline [from, to] stitched three wide
// across its direction, so diagonals weigh the same as stems, or polygons.
type Stroke = [number, number, number, number] | [Pt, Pt] | Pt[][]
const bowl: Pt[][] = [
  [[3, -0.5], [7.6, -0.5], [9.6, 0.4], [10.5, 2], [10.5, 5], [9.6, 6.6], [7.6, 7.5], [3, 7.5]],
  [[3.5, 1.5], [6.6, 1.5], [7.5, 2.4], [7.5, 4.6], [6.6, 5.5], [3.5, 5.5]],
]
const glyphs: Record<string, [number, Stroke[]]> = {
  H: [13, [[1, 0, 3, 13], [9, 0, 11, 13], [4, 6, 8, 7], [0, 0, 4, 0], [8, 0, 12, 0], [0, 13, 4, 13], [8, 13, 12, 13]]],
  A: [15, [[[6, 0], [2, 13]], [[8, 0], [12, 13]], [4, 8, 10, 9], [0, 13, 4, 13], [10, 13, 14, 13]]],
  P: [12, [[1, 0, 3, 13], [0, 0, 0, 0], [0, 13, 5, 13], bowl]],
  Y: [15, [[[2, 0], [7, 7]], [[12, 0], [7, 7]], [6, 7, 8, 13], [4, 13, 10, 13], [0, 0, 4, 0], [10, 0, 14, 0]]],
  N: [13, [[1, 0, 3, 13], [9, 0, 11, 13], [[2, 0], [10, 13]], [0, 0, 3, 0], [9, 0, 12, 0], [0, 13, 4, 13]]],
  E: [12, [[1, 0, 3, 13], [0, 0, 10, 1], [10, 0, 10, 3], [4, 6, 7, 7], [8, 5, 8, 8], [0, 12, 11, 13], [11, 10, 11, 13]]],
  W: [19, [[[2, 0], [6, 13]], [[9, 0], [6, 13]], [[9, 0], [12, 13]], [[16, 0], [12, 13]], [0, 0, 4, 0], [14, 0, 18, 0]]],
  R: [13, [[1, 0, 3, 13], [0, 0, 0, 0], [0, 13, 5, 13], [9, 13, 12, 13], bowl, [[7, 7], [10.5, 13]]]],
}
const GLYPH_ROWS = 14

function lettering(text: string, top: number) {
  const gap = 2
  const space = 6
  const width = [...text].reduce((sum, ch, i) => sum + (ch === ' ' ? space : glyphs[ch]![0]) + (i ? gap : 0), 0)
  let x = Math.round(MID - (width - 1) / 2)
  for (const ch of text) {
    if (ch === ' ') {
      x += space + gap
      continue
    }
    const [w, strokes] = glyphs[ch]!
    for (const s of strokes) {
      if (typeof s[0] === 'number') {
        const [c0, r0, c1, r1] = s as number[]
        rect(x + c0!, top + r0!, x + c1!, top + r1!, 'red')
      } else if (typeof s[0]![0] === 'number') {
        const [[ac, ar], [bc, br]] = s as [Pt, Pt]
        const a: Pt = [x + ac, top + ar]
        const b: Pt = [x + bc, top + br]
        region([x - 1, top, x + w, top + GLYPH_ROWS - 1], (c, r) => segmentDistance([c, r], a, b) <= 1.51, 'red')
      } else poly((s as Pt[][]).map((ring) => ring.map(([c, r]): Pt => [x + c, top + r])), 'red')
    }
    x += w + gap
  }
}

// ---- Rendering --------------------------------------------------------------

function weave(random: (key: string) => Random) {
  new paper.Layer({ name: 'linen' })
  // Aida cloth: thick warp and weft threads leave the ground showing only as
  // small holes at the stitch corners, and each woven block catches a sheen.
  new paper.Path.Rectangle({ name: 'linen-holes', point: [0, 0], size: [W, H], fillColor: linen.holes })
  let weft = ''
  let warp = ''
  for (let r = 0; r < ROWS; r++) weft += `M0 ${OY + r * S + S / 2}H${W}`
  for (let c = 0; c < COLS; c++) warp += `M${c * S + S / 2} 0V${H}`
  new paper.CompoundPath({ name: 'linen-weft', pathData: weft, strokeColor: linen.weft, strokeWidth: 4.5 })
  new paper.CompoundPath({ name: 'linen-warp', pathData: warp, strokeColor: linen.warp, strokeWidth: 4.5 })
  // The fabric runs past the stitch grid at the top and bottom; fill those rows too.
  new paper.CompoundPath({ name: 'linen-edges', pathData: `M0 ${OY / 2}H${W}M0 ${H - OY / 2}H${W}`, strokeColor: linen.weft, strokeWidth: OY })
  let sheen = ''
  for (let r = 0; r < ROWS; r++) sheen += `M1.8 ${OY + r * S + S / 2}H${W}`
  for (let c = 0; c < COLS; c++) sheen += `M${c * S + S / 2} ${OY + 1.8}V${H}`
  new paper.CompoundPath({ name: 'linen-sheen', pathData: sheen, strokeColor: linen.sheen, strokeWidth: 1.8, dashArray: [2.4, 3.6], opacity: 0.55 })
  // Fuzz: soft flecks of light and dark fiber mottle the weave, and some
  // half-cover the holes so they are not perfectly even.
  const rng = random('linen-fuzz')
  const fleck = (x: number, y: number) => `M${x.toFixed(1)} ${y.toFixed(1)}l0.01 0`
  const fuzz = { light: '', dark: '', fill: '' }
  for (let i = 0; i < 6000; i++) fuzz.light += fleck(rng.range(0, W), rng.range(0, H))
  for (let i = 0; i < 2500; i++) fuzz.dark += fleck(rng.range(0, W), rng.range(0, H))
  for (let i = 0; i < 6000; i++) {
    const c = Math.floor(rng.range(0, COLS + 1))
    const r = Math.floor(rng.range(0, ROWS + 1))
    fuzz.fill += fleck(c * S + rng.range(-1, 1), OY + r * S + rng.range(-1, 1))
  }
  new paper.CompoundPath({ name: 'linen-fuzz-light', pathData: fuzz.light, strokeColor: '#fffaf1', strokeWidth: 2.2, strokeCap: 'round', opacity: 0.5 })
  new paper.CompoundPath({ name: 'linen-fuzz-dark', pathData: fuzz.dark, strokeColor: '#d8c09b', strokeWidth: 1.8, strokeCap: 'round', opacity: 0.35 })
  new paper.CompoundPath({ name: 'linen-fuzz-holes', pathData: fuzz.fill, strokeColor: linen.warp, strokeWidth: 1.5, strokeCap: 'round', opacity: 0.7 })
  new paper.Path.Rectangle({
    name: 'linen-vignette',
    point: [0, 0],
    size: [W, H],
    fillColor: gradient([W / 2, H / 2], [0, 0], [['rgba(120, 88, 40, 0)', 0.6], ['rgba(120, 88, 40, 0.1)', 1]], true),
  })
}

/** Each chart cell becomes an X: a bottom leg, a top leg, their shadow, and a sheen. */
function stitch(random: (key: string) => Random) {
  const byMotif = new Map<string, [number, number, Thread][]>()
  for (const [key, cell] of cells) {
    const list = byMotif.get(cell.motif) ?? []
    list.push([key % COLS, Math.floor(key / COLS), cell.thread])
    byMotif.set(cell.motif, list)
  }
  const passes = [
    { pass: 'shadow', width: 3, opacity: 0.22 },
    { pass: 'under', width: 2.3, opacity: 1 },
    { pass: 'over', width: 2.45, opacity: 1 },
    { pass: 'sheen', width: 0.9, opacity: 0.6 },
  ]
  for (const layer of layers) {
    const parent = new paper.Layer({ name: layer.name })
    for (const name of layer.motifs) {
      const list = byMotif.get(name)
      if (!list) continue
      list.sort((a, b) => a[1] - b[1] || a[0] - b[0])
      const rng = random(name)
      const group = new paper.Group({ name, parent })
      const data = new Map<string, string>()
      const add = (pass: string, color: string, d: string) => data.set(`${pass}|${color}`, (data.get(`${pass}|${color}`) ?? '') + d)
      const j = () => rng.range(-0.35, 0.35)
      const seg = (ax: number, ay: number, bx: number, by: number) => `M${ax.toFixed(2)} ${ay.toFixed(2)}L${bx.toFixed(2)} ${by.toFixed(2)}`
      for (const [c, r, t] of list) {
        const x = c * S
        const y = OY + r * S
        const i = 0.8
        const under: [number, number, number, number] = [x + i + j(), y + S - i + j(), x + S - i + j(), y + i + j()]
        const over: [number, number, number, number] = [x + i + j(), y + i + j(), x + S - i + j(), y + S - i + j()]
        const thread = threads[t]
        add('shadow', thread.shadow, seg(under[0] + 0.5, under[1] + 0.7, under[2] + 0.5, under[3] + 0.7) + seg(over[0] + 0.5, over[1] + 0.7, over[2] + 0.5, over[3] + 0.7))
        add('under', rng.pick(thread.under), seg(...under))
        add('over', rng.pick(thread.over), seg(...over))
        const k = 0.28
        const [ax, ay, bx, by] = over
        add('sheen', thread.sheen, seg(ax + (bx - ax) * k + 0.45, ay + (by - ay) * k - 0.45, bx - (bx - ax) * k + 0.45, by - (by - ay) * k - 0.45))
      }
      for (const { pass, width, opacity } of passes)
        for (const [key, pathData] of data) {
          const [p, color] = key.split('|')
          if (p !== pass) continue
          new paper.CompoundPath({ parent: group, pathData, strokeColor: color, strokeWidth: width, strokeCap: 'round', opacity })
        }
    }
  }
}

// ---- The card ---------------------------------------------------------------

function border() {
  begin('border', 'frame-lines')
  rect(2, 2, MID, 2, 'red')
  rect(2, ROWS - 3, MID, ROWS - 3, 'red')
  rect(2, 2, 2, ROWS - 3, 'red')
  rect(16, 16, MID, 17, 'red')
  rect(16, ROWS - 18, MID, ROWS - 17, 'red')
  rect(16, 16, 17, ROWS - 17, 'red')

  // A chain of green diamonds, each holding a red cross, with red sprigs
  // between them. Tips fall on the band's ends, so every diamond is whole.
  begin('border', 'lattice')
  for (const axis of [9, ROWS - 10]) {
    for (let c = 20; c <= MID; c++) {
      const u = mod(c - MID, 12)
      const o = Math.round(5 * (1 - Math.abs(u - 6) / 6))
      set(c, axis - o, 'green')
      set(c, axis + o, 'green')
      if (u === 6) for (const [dc, dr] of [[0, 0], [1, 0], [-1, 0], [2, 0], [-2, 0], [0, 1], [0, -1], [0, 2], [0, -2]] as Pt[]) set(c + dc, axis + dr, 'red')
      if (u === 0 && c > 20) for (const s of [-1, 1]) for (const [dc, dr] of [[0, 3], [-1, 4], [1, 4]] as Pt[]) set(c + dc, axis + s * dr, 'red')
    }
  }
  const midRow = (ROWS - 1) / 2
  for (let r = 21; r <= ROWS - 22; r++) {
    const u = mod(r - midRow, 16)
    const o = Math.round(5 * (1 - Math.abs(u - 8) / 8))
    set(9 - o, r, 'green')
    set(9 + o, r, 'green')
    if (u === 8) for (const [dc, dr] of [[0, 0], [1, 0], [-1, 0], [2, 0], [-2, 0], [0, 1], [0, -1], [0, 2], [0, -2], [0, 3], [0, -3]] as Pt[]) set(9 + dc, r + dr, 'red')
    if (u === 0 && r > 21 && r < ROWS - 22) for (const s of [-1, 1]) for (const [dc, dr] of [[3, 0], [4, -1], [4, 1]] as Pt[]) set(9 + s * dc, r + dr, 'red')
  }

  begin('border', 'corner-stars')
  for (const cy of [9, ROWS - 10]) {
    star8(9, cy, 11, 6, null)
    star8(9, cy, 9.6, 4.4, 'red')
    for (let d = 2; d <= 7; d++) for (const [dc, dr] of [[d, 0], [-d, 0], [0, d], [0, -d]] as Pt[]) set(9 + dc, cy + dr, null)
    set(9, cy, 'gold')
  }
}

function crest() {
  begin('crest', 'olive-branches')
  line(bezier([42, 32], [64, 31], [79, 45], 14), 'green', 1.5)
  // [base, angle, length, width]
  const leaves: [Pt, number, number, number][] = [
    [[43, 32], 182, 14, 4.4],
    [[52, 32], -134, 13, 4.2],
    [[46, 32.4], 134, 12, 4.2],
    [[63, 33.6], -108, 10.5, 4],
    [[65, 35], 104, 7, 3.6],
    [[74, 39.6], -112, 12, 4],
  ]
  for (const [base, angle, length, width] of leaves) leaf(base, angle, length, width, 'green')
  line([[56, 32.6], [53.5, 37], [50, 39]], 'green')
  line([[53.5, 37], [57.5, 41.5]], 'green')
  berry(50, 41.6)
  berry(58, 44.4)

  // The birds and rosette are traced from the reference, stitch for stitch.
  begin('crest', 'birds')
  disc(103, 29.2, 3.1, 'green')
  poly([[[100.5, 27.5], [99.2, 31], [96.5, 34], [92, 37], [86.5, 40.5], [81.5, 44], [78.5, 46.5], [80, 48.6], [85, 46.6], [91, 44.6], [96, 43.6], [100.5, 42.2], [103.8, 39.5], [105.2, 35.5], [105.4, 32], [104.5, 30]]], 'green')
  poly([[[105.2, 27.9], [108.6, 29.3], [105.2, 30.7]]], 'green')
  for (const [c, r] of [[103, 29], [102, 36], [99, 39], [95, 41], [88, 43]] as Pt[]) set(c, r, null)
  for (const c of [94, 98]) {
    line([[c, 43], [c, 46]], 'green')
    rect(c - 1, 47, c + 1, 47, 'green')
  }

  // A teardrop wing with a flat top edge, spotted with open stitches.
  begin('crest', 'wings')
  const wing = poly([[[75, 26.3], [80, 25.5], [86, 25.3], [91, 25.8], [94.5, 27.5], [96.6, 30.5], [96.6, 34], [94.5, 36.8], [91, 37.6], [87, 36.4], [82, 33.2], [78, 29.5]]], 'red')
  const inWing = new Set(wing.map(([c, r]) => r * COLS + c))
  for (const [c, r] of wing) {
    const interior = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dc, dr]) => inWing.has((r + dr!) * COLS + c + dc!))
    if (interior && mod(r, 3) === 0 && mod(c + (mod(r, 6) ? 2 : 0), 4) === 0) set(c, r, null)
  }

  // The rosette: eight slender red rays, the diagonal ones longer, each tipped
  // with a small cross; a gold heart in four spotted petals; a pale cross
  // through the middle. Sized to leave a stitch or more of linen between it
  // and the frame, the beaks, and the lettering.
  begin('crest', 'rosette')
  const [cx, cy] = [MID, 36]
  const ring: Pt[] = Array.from({ length: 16 }, (_, k) => {
    const a = (k * Math.PI) / 8
    const radius = k % 2 ? 9.2 : k % 4 ? 17.4 : 15.2
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)]
  })
  poly([ring], 'red')
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4
    const reach = k % 2 ? 17.2 : 16.2
    const [tc, tr] = [Math.round(cx + reach * Math.cos(a)), Math.round(cy + reach * Math.sin(a))]
    for (const [dc, dr] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as Pt[]) set(tc + dc, tr + dr, 'red')
  }
  region([cx - 6, cy - 6, cx + 6, cy + 6], (c, r) => {
    const [x, y] = [Math.abs(c - cx), Math.abs(r - cy)]
    return x + y <= 10 && !(Math.min(x, y) <= 1 && Math.max(x, y) >= 5)
  }, 'gold')
  region([cx - 5, cy - 5, cx + 5, cy + 5], (c, r) => (c - cx) % 2 === 0 && (r - cy) % 2 === 0 && c !== cx && r !== cy, null)
  for (let d = -12; d <= 12; d++) {
    set(cx + d, cy, 'cream')
    set(cx, cy + d, 'cream')
  }
}

function town() {
  begin('town', 'buildings')
  const win = (c: number, r: number) => rect(c, r, c + 1, r + 2, 'red')
  // Back to front: each building clears what it hides.
  box(103, 98, 110, 103, 'red')
  win(106, 100)
  box(98, 103, 114, 140, 'red')
  win(102, 107)
  win(108, 107)
  win(102, 114)
  win(108, 114)

  box(85, 92, 93, 124, 'red')
  disc(89, 92, 3.6, null)
  region([85, 88, 93, 92], (c, r) => Math.hypot(c - 89, r - 92) <= 3.6, 'red')
  line([[89, 84], [89, 88]], 'red')
  rect(85, 98, 93, 98, 'red')
  arch(89, 3, 101, 105, 'red')
  arch(89, 3, 109, 113, 'red')

  box(76, 114, 96, 140, 'red')
  win(80, 118)
  win(85, 118)
  win(90, 118)
  win(80, 126)
  win(90, 126)

  box(70, 120, 78, 140, 'red')
  win(73, 124)

  box(45, 127, 54, 133, 'red')
  box(52, 123, 63, 133, 'red')
  arch(58, 3, 126, 133, 'red')
  win(47, 128)

  box(95, 123, 117, 142, 'red')
  win(99, 127)
  win(104, 127)
  arch(111, 3, 131, 136, 'red')

  box(114, 107, MID, 117, 'red')
  arch(120, 3, 109, 115, 'red')
  arch(MID, 3, 109, 115, 'red')

  box(115, 117, MID, 143, 'red')
  win(119, 121)
  win(123, 121)
  win(119, 127)
  arch(MID, 9, 131, 143, 'red')

  begin('town', 'dome')
  const inDome = (c: number, r: number) => r <= 106 && ((c - MID) / 13.5) ** 2 + ((r - 106.5) / 14) ** 2 <= 1
  region([MID - 14, 92, MID, 106], (c, r) => {
    if (!inDome(c, r)) return false
    const edge = !inDome(c - 1, r) || !inDome(c, r - 1) || !inDome(c, r + 1) && r < 106
    return edge || mod(c - MID + r, 4) === 0 || mod(c - MID - r, 4) === 0
  }, 'gold')
  line([[MID, 87], [MID, 92]], 'gold')
  line([[MID - 2, 89], [MID, 89]], 'gold')

  begin('town', 'steps')
  for (let k = 0; k <= 3; k++) {
    const r = 144 + 2 * k
    const half = 5 + k
    rect(MID - half, r, MID, r, 'red')
    set(MID - half, r + 1, k < 3 ? 'red' : null)
  }
}

function terraces() {
  begin('hills', 'terraces')
  // [left end, top row, bottom row, right end]
  const bands: [number, number, number, number][] = [
    [30, 131, 137, 69],
    [27, 137, 143, 114],
    [20, 143, 150, 121],
  ]
  for (const [c0, top, bottom, c1] of bands) {
    const h = bottom - top
    rect(c0, top, c1, bottom - 1, null)
    line([[c0, bottom], [c0 + h, top]], 'green')
    rect(c0 + h, top, c1, top, 'green')
    rect(c1, top, c1, bottom, 'green')
    // Sprigs every 6 stitches, staggered between bands.
    const phase = top === 137 ? 3 : 0
    for (let c = MID - 6 - phase; c > c0 + h + 1; c -= 6) {
      if (c >= c1 - 1) continue
      for (const [dc, dr] of [[0, 1], [0, 2], [-1, 3], [1, 3], [0, 4]] as Pt[]) set(c + dc, bottom - dr, 'green')
    }
  }
  rect(20, 150, 121, 150, 'green')
}

function trees() {
  begin('trees', 'cypresses')
  const [cx, top, bottom] = [66, 80, 127]
  for (let r = top; r <= bottom; r++) {
    const t = (r - top) / (bottom - top)
    const half = t < 0.65 ? 6.2 * (t / 0.65) ** 0.7 : 6.2 * Math.cos(((t - 0.65) / 0.35) * 1.2)
    for (let dc = -Math.floor(half); dc <= Math.floor(half); dc++) {
      const u = mod(r - top - 4, 5)
      const accent = (u === 0 && dc === 0 && r > top + 3) || (u === 2 && Math.abs(dc) === 2 && half > 3.5)
      set(cx + dc, r, accent ? null : 'green')
    }
  }
  rect(cx - 1, bottom, cx + 1, 130, 'green')

  begin('trees', 'olive-trees')
  line([[40, 130], [40, 124], [41, 119]], 'green', 2.5)
  const limbs: Pt[][] = [
    [[40.5, 121], [33, 113], [28, 106]],
    [[41, 119], [43, 110], [41, 103]],
    [[41, 121], [48, 113], [53, 105]],
    [[40, 124], [33, 120], [27, 116]],
    [[41, 122], [49, 119], [54, 116]],
  ]
  let alternate = 0
  for (const limb of limbs) {
    line(limb, 'green', 1.2)
    const [, , tip] = limb
    for (let k = 0; k < limb.length - 1; k++) {
      const [ax, ay] = limb[k]!
      const [bx, by] = limb[k + 1]!
      const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI
      for (const t of [0.35, 0.7, 1]) {
        const side = alternate++ % 2 ? 1 : -1
        leaf([ax + (bx - ax) * t, ay + (by - ay) * t], angle + side * 45, 5, 2.2, 'green')
      }
    }
    if (tip) leaf(tip, (Math.atan2(tip[1] - limb[1]![1], tip[0] - limb[1]![0]) * 180) / Math.PI, 5, 2.2, 'green')
  }
  for (const [c, r] of [[29, 120], [51, 120], [36, 109], [47, 106]] as Pt[]) {
    region([c - 1, r - 1, c + 1, r + 1], () => true, 'gold')
    set(c, r, null)
  }
}

export default {
  width: W,
  height: H,
  seed: 'tatreez-new-year',
  draw({ random }) {
    border()
    crest()
    begin('lettering', 'happy-new-year', false)
    lettering('HAPPY NEW YEAR', 57)
    begin('sky', 'stars')
    sparkle(40, 90, 3)
    sparkle(80, 87, 2)
    sparkle(101, 83, 3)
    sparkle(112, 93, 2)
    sparkle(MID, 80, 4)
    town()
    terraces()
    trees()
    weave(random)
    stitch(random)
  },
} satisfies Artwork
