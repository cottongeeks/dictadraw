import paper from 'paper'
import { gradient, type Artwork } from '../../src/index.ts'

type Ink = string | paper.Color
const snow = '#fff9eb',
  bark = '#291f20',
  ice = '#90b4b9'
const wash = (a: number, b: number, ...colors: string[]) => gradient([0, a], [0, b], colors)

export default {
  width: 1000,
  height: 700,
  seed: 'Drava',
  draw({ random }) {
    let g!: paper.Group
    function group(name: string) {
      g = new paper.Group({ name })
      return random(name)
    }
    function paint(pathData: string, fillColor: Ink | null, strokeColor?: Ink, strokeWidth = 1) {
      return new paper.Path({ parent: g, pathData, fillColor, strokeColor, strokeWidth, strokeCap: 'round', strokeJoin: 'round' })
    }
    function line(d: string, color: Ink, width = 1) {
      return paint(d, null, color, width)
    }
    function oval(x: number, y: number, w: number, h: number, fillColor: Ink) {
      return new paper.Path.Ellipse({ parent: g, center: [x, y], radius: [w, h], fillColor })
    }
    function place(x: number, y: number, s: number) {
      for (const item of g.children) if (item.strokeColor) item.strokeWidth *= s
      g.scale(s, new paper.Point(0, 0))
      g.translate([x, y])
    }
    new paper.Layer({ name: 'evening' })
    group('afterglow')
    paint('M-10 -10H1010V710H-10Z', wash(0, 324, '#243745', '#384d55', '#526565', '#78866e', '#b7ad78'))
    for (const [i, [x, y, s]] of (
      [
        [545, 91, 0.86],
        [830, 182, 1],
        [478, 250, 0.57],
      ] as const
    ).entries()) {
      const r = group(`cloud-${i}`)
      oval(0, 0, 115, 6, '#213d443d')
      for (let j = -5; j <= 5; j++) {
        const h = r.vary(35 - 5 * Math.abs(j), 0.25)
        oval(j * 16, -h * 0.39, h * 0.86, h * 0.58, wash(-h, 4, '#c7c4aa', '#7b8b83', '#374e52', '#374e5200'))
      }
      g.opacity = 0.65
      place(x, y, s)
    }
    new paper.Layer({ name: 'plain' })
    for (let j = 0; j < 2; j++) {
      const r = group(`woods-${j}`)
      for (let x = 0; x < 1020; x += r.range(6, 15)) {
        const y = 311 + 16 * j + 9 * Math.sin(x / 55) + r.range(-8, 7)
        const h = r.range(16, 34)
        oval(x, y, 20, h, wash(y - 30, y + 15, j ? '#669399' : '#86a7a7', '#305866'))
        const leaves = r.fork(x)
        for (let k = 0; k < 14; k++) {
          const dx = leaves.range(-18, 18)
          oval(
            x + dx,
            y - h * Math.sqrt(1 - (dx * dx) / 400) + leaves.range(-2, 12),
            leaves.range(2, 7),
            leaves.range(2, 8),
            leaves.pick(['#b4d2c63e', '#264e6245', '#5f929686']),
          )
        }
      }
    }
    for (let j = 0; j < 5; j++) {
      const r = group(`field-${j}`),
        y = 319 + 24 * j
      let d = `M-100 ${y}`
      for (let x = 0; x <= 1100; x += 100) d += ` C${x - 65} ${y - 5} ${x - 44} ${y + 6} ${x} ${r.range(y - 9, y + 9)}`
      paint(d + 'V710H-100Z', wash(y - 10, y + (j === 4 ? 310 : 44), j < 2 ? '#b7cccc' : '#f6f3e7', j === 4 ? '#bfd5d3' : '#7099a3'))
    }
    const drifts = group('drifts')
    for (let i = 0; i < 170; i++) {
      const x = drifts.range(0, 1000),
        y = drifts.range(405, 710),
        w = drifts.range(30, 120),
        h = drifts.range(6, 24)
      oval(x, y, w, h, wash(y - h, y + h, '#fffdf185', '#a3bfbd27', '#477b8b00')).rotate(9 * Math.sin(i))
    }
    group('backwater')
    paint(
      'M1000 415C860 413 820 438 692 432S533 404 454 436Q391 451 437 462C399 481 493 500 565 470Q853 420 1000 445Z',
      wash(419, 500, '#769e9b', '#194752'),
    )
    const water = group('brook')
    const bank =
      'M1020 537C941 520 842 536 880 556C831 552 769 562 797 581C747 575 676 591 704 608C644 604 591 625 617 642C546 640 472 671 493 678Q411 680 393 710'
    const lip = line(bank, '#fdf7e691', 17)
    line(bank, ice, 7)
    const slush = water.fork('slush')
    for (let i = 0; i < 700; i++) {
      const p = lip.getPointAt(slush.range(0, lip.length))
      oval(p.x, p.y - slush.range(0, 12), slush.range(1, 11), slush.range(0.5, 3), slush.pick(['#fffbed99', '#e7efde8a', '#77a3ae55']))
    }
    const pool = paint(bank + 'H1020Z', wash(526, 710, '#15373a', '#236064', '#123d49'))
    line(bank, '#0c3037', 3)
    for (let i = 0; i < 850; i++) {
      const x = water.range(430, 1000),
        y = water.range(535, 700),
        w = water.range(1, 22)
      if (pool.contains([x - w, y - 3])) oval(x, y, w, water.range(0.15, 0.85), water.pick(['#a3d8c635', '#0821334a', '#0f313e73']))
    }
    function sedge(name: string, x: number, y: number, s: number, wet = false) {
      const r = group(name)
      const spread = r.range(11, 32),
        lean = r.range(-16, 16),
        count = r.range(12, 37)
      oval(0, 0, spread * 1.4, 5, wet ? '#092e35' : '#52747a33')
      for (let j = 0; j < count; j++) {
        const a = r.range(-spread, spread),
          b = a * r.range(0.7, 2.6) + lean,
          h = r.range(14, 70) - Math.abs(b) * 0.16
        const d = `M${a} ${r.range(-2, 4)}Q${a * 0.6 + b * 0.4} ${-h * r.range(0.85, 1.55)} ${b} ${-h}`
        if (wet) line(`M${a} 2Q${a * 0.6 + b * 0.4} ${h} ${b} ${h * 0.78}`, '#071d25a6', 1.2)
        line(d, r.pick(['#583621', '#b57e3a', '#775026', '#423426']), 1.8)
        line(d, '#ffe2a0', 0.6)
        if (j % 3 === 0) {
          oval(b, -h, 2, 5, '#875328').rotate(b * 1.6)
          oval(b, -h - 2, 1.5, 4, snow).rotate(b * 1.6)
        }
      }
      if (wet) line('M-27 1Q-5 4 31 0', '#a0bdb3')
      place(x, y, s)
    }
    sedge('rushes', 708, 614, 0.82, true)
    sedge('rushes-east', 947, 541, 0.68, true)
    sedge('rushes-west', 517, 683, 0.48, true)
    sedge('reed-bed', 512, 468, 0.45)
    group('near-bank')
    paint('M675 714Q709 688 787 683Q767 658 879 663Q858 626 1007 635V714Z', wash(635, 714, snow, '#90adb4'))
    sedge('reed-plumes', 917, 667, 1.45)
    sedge('reed-tuft', 803, 695, 0.75)
    sedge('reed-tips', 986, 682, 0.67)
    for (const [i, [x, y]] of (
      [
        [14, 512],
        [130, 491],
        [197, 503],
        [310, 463],
        [39, 443],
        [520, 527],
        [368, 554],
        [434, 595],
        [409, 681],
        [136, 668],
        [27, 687],
        [562, 615],
        [601, 540],
        [765, 546],
        [870, 495],
        [980, 525],
        [483, 402],
        [331, 414],
        [385, 639],
        [180, 610],
        [660, 578],
        [73, 650],
        [315, 680],
      ] as const
    ).entries())
      sedge(`stubble-${i}`, x, y, ((y - 300) / 830) * random(`height-${i}`).range(0.55, 1.42))
    group('sleigh-road')
    const lane = 'M397 386C479 422 261 518 -32 556L-32 633C298 563 488 432 402 386Z'
    const verge = line(lane, '#ffffff61', 10)
    const rut = random('ruts')
    for (let i = 0; i < 640; i++) {
      const p = verge.getPointAt(rut.range(0, verge.length))
      oval(
        p.x,
        p.y + rut.range(-6, 6),
        rut.range(0.8, 6),
        rut.range(0.4, 2.5),
        rut.pick(['#ffffecd9', '#aec6c759', '#729ba344']),
      ).rotate(-18)
    }
    paint(lane, wash(390, 620, '#8caeaf', '#d1e0dc', '#97b7be'))
    for (const f of [0.16, 0.22, 0.76, 0.82])
      line(
        `M400 386C${479 + 9 * f} ${422 + 10 * f} ${261 + 37 * f} ${518 + 45 * f} -32 ${556 + 77 * f}`,
        f === 0.16 || f === 0.76 ? '#749aa3' : '#fff9ebaa',
        2,
      )

    // Curved, tapering forks with snow only on upward-facing shoulders.
    function tree(name: string, x: number, y: number, s: number, depth: number, color = bark) {
      const r = group(name),
        tips = r.fork('twigs')
      oval(0, 0, 51, 12, gradient([0, 0], [51, 0], ['#46727b88', '#46727b00'], true))
      function fork(a: number, b: number, angle: number, len: number, w: number, n: number) {
        const dx = Math.sin(angle) * len,
          dy = -Math.cos(angle) * len
        const u = a + dx,
          v = b + dy,
          bend = r.range(-0.23, 0.23) * len
        const cx = a + dx * 0.44 + bend * Math.cos(angle),
          cy = b + dy * 0.44 + bend * Math.sin(angle)
        const ox = Math.cos(angle) * w,
          oy = Math.sin(angle) * w
        const edge = `M${a - ox} ${b - oy}Q${cx - ox * 0.64} ${cy - oy * 0.64} ${u - ox * 0.55} ${v - oy * 0.55}`
        paint(
          edge + `L${u + ox * 0.55} ${v + oy * 0.55}Q${cx + ox * 0.62} ${cy + oy * 0.62} ${a + ox} ${b + oy}Z`,
          color,
          color,
          0.48 / s ** 0.5,
        )
        if (n > 0) {
          oval(u, v, w * 0.6, w * 0.6, color)
          for (const sign of [-1, 1]) fork(u, v, angle * 0.74 + sign * r.range(0.24, 0.85), len * r.range(0.61, 0.82), w * 0.61, n - 1)
        } else if (s > 0.3) {
          for (const sign of [-1, 1]) {
            const t = angle + sign * tips.range(0.2, 0.88),
              reach = tips.range(3, 10)
            const endX = u + reach * Math.sin(t),
              endY = v - reach * Math.cos(t)
            line(`M${u} ${v}Q${endX - sign * 2} ${v - 1} ${endX} ${endY}`, color, s > 0.5 ? 0.58 : 1.15)
            if (tips.next() < 0.18) oval(endX, endY, 0.95, 0.65, snow)
          }
        }
        if (Math.abs(angle) > 0.55 && n > 0 && r.next() < 0.72) {
          const k = Math.sign(angle)
          paint(
            `M${a + dx * 0.04} ${b + dy * 0.04 - w * 0.4}Q${cx - k * ox * 0.98} ${cy - k * oy * 1.45} ${u} ${v - w * 0.43}Q${cx - k * ox * 0.24} ${cy - k * oy * 0.26} ${a} ${b}Z`,
            snow,
          )
        }
      }
      paint('M-17 1C-7 -32 -18 -39 -12 -67C-7 -94 -22 -126 -11 -156L7 -160C-1 -121 10 -103 5 -70C1 -34 12 -9 17 0Q4 -5 -17 1', color)
      const grain = r.fork('bark')
      for (let j = 0; j < 22; j++) {
        const a = grain.range(-6, 6)
        line(
          `M${a * 1.8} -5C${a - 4} -36 ${a - 4} -48 ${a - 3} -81S${a - 8} -117 ${a - 2} -148`,
          grain.pick(['#ac876344', '#100f1999', '#bd946132']),
          grain.range(0.35, 1.8),
        )
      }
      for (const [i, angle] of [-1.14, 1.07, -0.6, 0.54, 0].entries()) fork(-3, -112 - i * 11, angle, r.range(49, 68), 8, depth)
      if (s < 0.5) g.scale(1.18, 0.81, new paper.Point(0, 0))
      else g.scale(0.77, 1, new paper.Point(0, 0))
      place(x, y, s)
    }
    function house(name: string, x: number, y: number, s: number) {
      const wood = group(name)
      oval(107, 0, 146, 11, wash(-10, 11, '#43748100', '#43748188', '#43748100'))
      if (name === 'shed' || name === 'byre') {
        const open = name === 'shed'
        paint('M6 -2L2 -96L113 -91L236 -101L231 -11L114 4Z', '#392721', bark, 3)
        for (let a = 116; a < 230; a += wood.range(6, 11)) {
          line(`M${a} ${-89 - (a - 116) * 0.09}l-2 86`, wood.pick(['#563829', '#61452f', '#876040', '#493327']), wood.range(4, 8))
        }
        line('M118 -65L231 -78L118 -15L230 -27', '#34251f', 6)
        paint('M12 -4V-87L106 -82L110 -1Z', '#201b1b')
        if (open) {
          for (let j = 0; j < 6; j++) {
            for (let a = 18 + (j % 2) * 6; a < 104; a += wood.range(11, 15)) {
              const b = -9 - j * 11 + wood.range(-2, 2)
              if (j > 3 && a < 52) continue
              const end = wood.pick(['#be824a', '#86502d', '#cf965a', '#a36139'])
              if (wood.next() < 0.5) {
                paint(`M${a - 7} ${b + 4}l4 -10l10 2l-1 7Z`, end, bark, 1.5).rotate(wood.range(-45, 45))
              } else {
                oval(a, b, wood.range(5, 8), wood.range(4, 6), end)
                line(`M${a} ${b}l${wood.range(-5, 5)} -4`, '#663c29', 1.3)
              }
            }
          }
          for (const a of [1, 109, 229]) line(`M${a} ${a === 229 ? -13 : -6}L${a + 3} -92`, '#704734', 10)
          line('M9 -43L39 -83H78L110 -52', '#845836', 7)
        } else {
          paint('M11 -2L17 -80H97L103 0Z', '#6d4530')
          line('M16 -67H95L18 -15H95', '#3a241b', 7)
          line('M58 -78V0', bark, 4)
        }
        line('M-11 -95L111 -88L251 -101', '#281d1c', 15)
        paint(
          open
            ? 'M-21 -96Q-30 -106 -7 -115L131 -131Q169 -135 185 -126L251 -110Q269 -96 249 -95Q178 -95 115 -82Q62 -91 -21 -96Z'
            : 'M-18 -97L28 -157L179 -151L253 -97L108 -82Z',
          wash(open ? -134 : -156, -82, snow, '#e1e6da', '#a2b8ba'),
        )
        line('M-13 -105Q45 -98 114 -94L239 -105', '#fffbedaa', 7)
        paint('M-20 1Q10 -12 39 -5T95 -6Q113 -14 142 -8L245 -16L237 -4L112 8Z', wash(-14, 6, snow, '#c5d8d6'))
        if (open) g.scale(0.77, 1.22, new paper.Point(110, 0))
        place(x, y, s)
        return
      }
      const farm = name === 'farm'
      const hip = name === 'smithy' || name === 'grange'
      paint('M0 0V-69L51 -140L111 -55V4Z', wash(-74, 4, '#73341d', '#da752c', '#b44c1e'), bark)
      paint('M111 4L238 -7V-76L111 -58Z', wash(-66, 0, '#622c1b', '#b95c22', '#8a371b'), bark)
      if (farm) {
        paint('M1 -65L109 -57L110 -38Q57 -52 1 -50Z', wash(-64, -40, '#341c19cd', '#70291600'))
        paint('M110 -52L238 -70L238 -42L111 -32Z', wash(-56, -32, '#341511ee', '#7c361700'))
        for (let j = 0; j < 260; j++) {
          const a = wood.range(2, 235),
            b = wood.range(-45, -10)
          oval(a, b, wood.range(0.4, 4), wood.range(0.25, 1.5), wood.pick(['#55211840', '#f8ac524d', '#88301a63']))
        }
        for (let j = 0; j < 3; j++) {
          for (let a = 4 + 7 * (j % 2); a < 231; a += wood.range(13, 19)) {
            const b = (a < 110 ? a * 0.04 : (240 - a) * 0.08 - 7) - j * 4 - 2
            line(`M${a} ${b}l${wood.range(8, 14)} -.5`, wood.pick(['#843720', '#743025', '#b65e38', '#a04d2e']), 3.3)
          }
        }
        for (let a = 114; a < 237; a += 14) line(`M${a} ${-48 - (a - 110) * 0.1}l-2 6`, '#43261e', 4)
      }
      paint('M0 -66L51 -140L111 -55Z', '#64321e')
      for (let j = 0; j < 100; j++) {
        const a = wood.range(2, 102),
          h = Math.min(a, 104 - a) * 1.36
        line(`M${a} ${-66 + a * 0.1}v${-h}`, wood.pick(['#321a1588', '#e8a25c66']), wood.range(0.4, 1.5))
      }
      paint('M-18 -64L45 -148L180 -152L252 -68L108 -49L50 -126L-9 -57Z', '#492624')
      if (farm) {
        line('M-8 -59L47 -124L99 -51', '#aa6236', 4)
        line('M0 -64L100 -56', '#3f231b', 5)
        line('M2 -62L100 -54', '#bf7440', 1.5)
        for (const a of [6, 26, 72, 91]) oval(a, -64 + a * 0.08, 1.6, 1.4, '#dba95e')
      }
      const roof = paint(
        hip
          ? 'M-25 -68Q-11 -106 42 -147Q53 -157 89 -155L166 -151Q186 -151 200 -132L256 -71Q268 -55 240 -57L105 -48Q51 -50 -12 -57Q-26 -58 -25 -68Z'
          : farm
            ? 'M-29 -68Q4 -119 33 -149Q42 -161 85 -157Q130 -152 184 -158Q198 -160 203 -141Q229 -96 255 -73Q262 -60 245 -61Q174 -59 107 -47Q98 -46 93 -57L61 -113Q58 -121 39 -119L-14 -61Q-32 -50 -29 -68Z'
            : 'M-20 -60L27 -157Q44 -168 81 -163L179 -158L249 -65Q193 -54 104 -47L64 -130L42 -131L-5 -56Z',
        wash(-164, -45, snow, '#c2d3d1', '#f8f4e5', '#f7f4e5', '#aec2c3'),
      )
      if (hip) paint('M44 -143Q20 -130 -21 -64L103 -50Z', wash(-144, -51, '#b1c6c9', '#fff8e7'))
      else
        paint(
          'M35 -147Q47 -159 85 -156Q134 -151 182 -157Q192 -159 204 -134Q139 -125 74 -131Q62 -145 35 -147',
          wash(-158, -128, snow, '#c2d4d5'),
        )
      const frost = wood.fork('frost')
      for (let i = 0; i < (s === 1 ? 950 : 100); i++) {
        const p = roof.getPointAt(frost.range(0, roof.length))
        oval(p.x, p.y, frost.range(0.5, 4), frost.range(0.5, 2.7), frost.pick(['#fff9e997', '#d6dfd89a', '#93aeae42']))
        const a = frost.range(36, 230),
          b = frost.range(-150, -57)
        if (roof.contains([a, b]))
          oval(a, b, frost.range(2, 12), frost.range(0.3, 2.5), frost.pick(['#fffbe93a', '#65889513'])).rotate(54)
      }
      if (name !== 'grange') {
        paint('M151 -148L150 -183H168V-150Z', '#8b4224', bark)
        paint('M151 -148L150 -183L157 -181V-147Z', '#c47647')
        for (let j = 0; j < 5; j++) {
          line(`M151 ${-178 + j * 6}l17 2`, '#4f2922')
          line(`M${j % 2 ? 156 : 162} ${-177 + j * 6}v5`, '#50271c')
        }
        line('M148 -181H171', '#47251e', 4)
        oval(159, -184, 14, 4, snow)
        paint('M143 -149Q153 -155 165 -152L183 -145L155 -146Z', wash(-154, -145, snow, '#b6c8c8'))
      }
      if (!hip) {
        paint('M36 -71V-91Q50 -103 64 -91V-71Z', bark, '#a36538', 2)
        paint('M54 -94L62 -91V-72H53Z', '#79432b')
        line('M56 -91V-74', '#bf7742')
        line('M32 -70H68', snow, 4)
      }
      if (farm) {
        for (const a of [124, 131, 138]) for (const b of [-29, -22]) paint(`M${a} ${b}h4v4h-4Z`, bark, '#d8944a', 0.9)
        for (const a of [6, 83]) {
          paint(`M${a} -44h10v27h-10Z`, '#43513a', bark)
          for (const b of [-40, -24]) line(`M${a} ${b}h9`, '#b78d50', 1.5)
          line(`M${a + 4} -42v23`, '#28312b')
        }
      }
      for (const a of farm ? [18, 59, 208] : hip ? [33, 115, 203] : [13, 62, 124, 208]) {
        paint(`M${a} -18v-22h21v22Z`, wash(-40, -18, '#59291c', '#ffbf53'), '#512a1d', 3)
        line(`M${a - 3} -16h27`, snow, 2.4)
        line(`M${a - 2} -18v-24h25v24`, '#f3b455', 1.5)
        line(`M${a + 10} -40v22`, '#623427', 2)
        line(`M${a} -30h21`, '#623427', 2)
      }
      paint('M160 -1V-43L192 -46V-4Z', '#294444', bark, 3)
      for (let a = 163; a < 192; a += 4) line(`M${a} -41v36`, '#899258', 1.2)
      line('M176 -42v38', bark, 2)
      if (farm) {
        for (const b of [-35, -12]) {
          line(`M160 ${b}l10 -1`, '#231d19', 2.5)
          line(`M192 ${b - 2}l-10 1`, '#231d19', 2.5)
          oval(169, b - 1, 0.8, 0.8, '#bd905d')
          oval(183, b - 1, 0.8, 0.8, '#bd905d')
        }
        line('M158 -3L194 -6', '#583b29', 5)
      }
      oval(181, -23, 1.8, 1.8, '#ffd379')
      paint('M-8 3Q17 -6 45 -1T100 -2Q115 -6 137 -2L242 -10L250 0L109 8Z', wash(-9, 7, snow, '#cfddda'))
      if (name === 'smithy') g.scale(-1, 0.86, new paper.Point(115, 0))
      if (name === 'grange') g.scale(1.08, 0.66, new paper.Point(115, 0))
      place(x, y, s)
    }
    new paper.Layer({ name: 'orchards' })
    for (const [i, [x, y, s]] of (
      [
        [28, 378, 0.28],
        [305, 359, 0.24],
        [461, 367, 0.25],
        [535, 389, 0.19],
        [930, 371, 0.26],
        [830, 387, 0.33],
        [704, 427, 0.85],
        [977, 470, 0.34],
        [268, 448, 0.27],
        [446, 477, 0.22],
      ] as const
    ).entries())
      tree(`pear-${i}`, x, y, s, 4, '#36403a')
    house('smithy', 326, 387, 0.29)
    house('mill', 414, 389, 0.35)
    house('byre', 545, 380, 0.24)
    house('grange', 906, 397, 0.31)
    new paper.Layer({ name: 'homestead' })
    tree('west-willow', 94, 474, 0.98, 6)
    tree('east-willow', 218, 484, 1.13, 6)
    house('farm', 584, 504, 1)
    house('shed', 880, 498, 0.43)
    tree('plum', 800, 523, 0.4, 4)
    tree('apple', 472, 569, 0.33, 4)
    tree('thorn', 91, 630, 0.35, 4, '#613522')
    tree('quince', 276, 691, 0.35, 4, '#532c22')
    tree('blackthorn', 374, 664, 0.22, 4, '#533829')
    tree('sapling', 158, 457, 0.21, 4, '#403633')
    tree('crabapple', 27, 438, 0.29, 4, '#38302b')
    group('wattle')
    for (let j = 0; j < 9; j++) {
      line(`M550 ${544 - j * 3}q35 -2 69 -12t65 -17`, j % 2 ? '#755037' : '#422c20', 2.3)
    }
    for (let j = 0; j <= 12; j++) {
      const x = 550 + 11 * j,
        y = 544 - j * 2.45 + 3 * Math.sin(j * 0.38),
        w = j % 6 === 0 ? 9 : 3
      line(`M${x} ${y}l3 ${-27 - w}`, '#3e2b22', w)
      line(`M${x - 1} ${y}l3 ${-27 - w}`, '#92613c', w * 0.35)
      oval(x + 3, y - 27 - w, w * 0.75, w * 0.41, snow)
    }
    line('M549 518Q585 517 619 506T685 489', snow, 3)
    group('well')
    oval(0, 0, 41, 7, '#48707a55')
    for (let j = 0; j < 4; j++) {
      oval(0, -j * 7, 25, 7, bark)
      paint(`M-25 ${-j * 7}q25 12 50 0v-7h-50Z`, gradient([-25, 0], [25, 0], ['#483731', '#97805d', '#322724']), bark, 0.8)
      for (let a = -19 + (j % 2) * 6; a < 23; a += 13) line(`M${a} ${-j * 7 + 4 - a * a * 0.008}v-6`, bark)
    }
    oval(0, -28, 28, 9, snow)
    oval(0, -28, 21, 5, '#392a24')
    line('M1 -26Q11 -55 26 -60', bark, 4)
    line('M1 -27Q11 -56 26 -61', '#aa774c', 1.4)
    place(714, 539, 1)
    new paper.Layer({ name: 'homeward' })
    const sticks = group('sledge')
    oval(-71, 13, 41, 3, '#527b81aa').rotate(-19)
    line('M-52 -3L-14 -31L-60 -8', '#442e22', 1.3)
    line('M-108 23L-51 4Q-44 1 -45 -5', bark, 3)
    for (const d of ['M-103 16L-53 0', 'M-96 14l2 4', 'M-63 3l2 4']) line(d, '#5c351f', 4)
    for (let i = 0; i < 28; i++) {
      const a = sticks.range(-112, -96),
        b = sticks.range(-5, 13)
      line(`M${a} ${b}Q-92 ${b + 3} ${sticks.range(-65, -50)} ${b - 17}`, sticks.pick([bark, '#805131', '#af7542', '#402819']), 1.45)
    }
    for (const a of [-91, -75]) line(`M${a} ${-8 - (a + 91) * 0.3}q7 4 7 19`, '#f1d495', 2)
    place(308, 511, 1)
    group('wood-gatherer')
    oval(-1, -1, 24, 4, '#40677288')
    paint('M-9 -20L-13 -5L-8 -2L-15 1L-20 -5L-15 -21Z', bark)
    paint('M0 -19L6 -3L17 -5Q18 -9 11 -9L8 -22Z', bark)
    paint(
      'M6 -52Q-8 -52 -10 -36L-21 -16Q-11 -10 12 -17L7 -34L13 -44Z',
      gradient([-17, -30], [10, -30], ['#261e21', '#674331', '#342522']),
      bark,
    )
    paint('M5 -45Q-4 -43 -9 -37L-18 -33L-15 -28Q3 -30 6 -41', '#462e24', bark)
    oval(-17, -30, 3, 3, bark)
    paint('M10 -61L17 -60L20 -54L17 -53L16 -49L10 -49Z', '#eda46a', bark)
    paint('M17 -59Q14 -71 4 -65Q0 -62 -1 -54L-15 -46L-5 -46L-8 -41L5 -49L15 -46Q7 -55 17 -59Z', '#c52312', '#722011')
    for (const [x, y] of [
      [5, -61],
      [9, -64],
      [5, -55],
      [1, -51],
      [10, -59],
      [-6, -47],
    ] as const)
      oval(x, y, 1, 1, '#ffd985')
    line('M8 -42L13 -32L18 -28', bark, 5)
    oval(15, -56, 0.8, 0.8, bark)
    for (let j = 0; j < 5; j++) line(`M${j * 3 - 7} -32l${j - 4} 14`, '#c698624d', 0.8)
    place(308, 511, 1)
    // Bend neighbouring outlines together, so boards still meet at the corners.
    for (const item of paper.project.getItems({ class: paper.Path })) {
      if (!(item instanceof paper.Path)) continue
      const amount = item.layer.name === 'homeward' ? 0.32 : item.layer.name === 'plain' ? 1 : 0.62
      for (const curve of [...item.curves]) {
        for (let n = Math.ceil(curve.length / 3); n > 1; n--) curve.divideAtTime((n - 1) / n)
      }
      for (const { point } of item.segments) {
        const { x, y } = point
        point.x +=
          amount * (1.45 * Math.sin(y * 0.071 + x * 0.023) + 0.42 * Math.sin(x * 0.35 - y * 0.29) + 0.29 * Math.cos(y * 1.18 + x))
        point.y +=
          amount *
          (1.6 * Math.sin(x * 0.054 - y * 0.036) + 0.56 * Math.cos(x * 0.24 + y * 0.43) + 0.39 * Math.sin(x * 1.71 - y * 0.91))
      }
    }
    new paper.Layer({ name: 'glaze' })
    for (const [i, strokeColor] of [
      wash(245, 360, '#fff1c80e', '#fff1c826'),
      wash(245, 360, '#23172910', '#2317291c'),
      wash(245, 360, '#fff2d406', '#fff2d40f'),
      wash(245, 360, '#203e440a', '#203e440e'),
      '#faf1c607',
      '#183a4509',
    ].entries()) {
      const brush = group(`scumble-${i}`)
      const size = i < 2 ? 1 : i < 4 ? 3 : 9
      const marks = new paper.CompoundPath({ parent: g, strokeColor, strokeWidth: size, strokeCap: 'round' })
      for (let j = 0; j < 21000 / size; j++) {
        const x = brush.range(0, 1000),
          y = brush.range(0, 700)
        marks.moveTo(new paper.Point(x, y))
        marks.lineBy(new paper.Point(brush.range(0.4, 2.4) * size, brush.range(-0.9, 0.9) * size))
      }
    }
  },
} satisfies Artwork
