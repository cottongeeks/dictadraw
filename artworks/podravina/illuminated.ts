import paper from 'paper'
import { Resvg } from '@resvg/resvg-js'
import { gradient, leaf, petal, type Artwork } from '../../src/index.ts'
import winter from './scene.ts'

const gold = '#d4a354',
  ivory = '#fff4d8'
const wash = (top: number, bottom: number, ...stops: string[]) => gradient([0, top], [0, bottom], stops)

export default {
  ...winter,
  draw(context) {
    winter.draw(context)
    const { random } = context
    const find = (name: string) => paper.project.getItem({ name }) as paper.Group
    const fill = (name: string, ink: paper.Color) => {
      find(name).firstChild.fillColor = ink
    }
    fill('afterglow', wash(0, 330, '#1e5088', '#22538e', '#295d9e', '#3668a5', '#4b79ac'))
    // Follow a shared current so adjacent bristles sweep around the same bends.
    const sky = find('afterglow')
    const slope = (x: number, y: number) =>
      -0.46 + 0.19 * Math.sin(x / 51 + y / 64) + 0.13 * Math.cos(y / 25 - x / 83) + 0.09 * Math.sin((x + y) / 18)
    for (const [i, strokeColor] of ['#12377515', '#a0caff11', '#1438740a', '#8ab6ef08'].entries()) {
      const name = `cobalt-bristles-${i}`,
        brush = random(name)
      const marks = new paper.CompoundPath({ parent: sky, name, strokeColor, strokeWidth: i < 2 ? 0.62 : 1.65, strokeCap: 'round' })
      for (let j = 0; j < (i < 2 ? 9900 : 3000); j++) {
        const x = brush.range(-48, 1000),
          y = brush.range(0, 349),
          w = brush.range(7, 36),
          k = slope(x, y)
        const end = y + w * slope(x + w / 2, y + (w * k) / 2) + brush.range(-1.5, 1.5)
        marks.moveTo(new paper.Point(x, y))
        marks.cubicCurveTo(
          new paper.Point(x + w / 3, y + (k * w) / 3),
          new paper.Point(x + (w * 2) / 3, end - (w * slope(x + w, end)) / 3),
          new paper.Point(x + w, end),
        )
      }
    }
    for (const [j, color] of ['#fff1c818', '#2317290e', '#fff2d409', '#203e4407', '#faf1c605', '#183a4505'].entries()) {
      find(`scumble-${j}`).firstChild.strokeColor = wash(240, 355, '#ffffff00', color)
    }
    for (let j = 0; j < 3; j++) {
      const cloud = find(`cloud-${j}`),
        wisps = random(`wisps-${j}`)
      cloud.opacity = 0.98
      for (const p of cloud.children.slice(1)) {
        p.fillColor = wash(p.bounds.top, p.bounds.bottom, '#fffaf1', '#f5e5d9', '#b0b8d3', '#677fae00')
        const b = p.bounds
        for (let i = 0; i < 42; i++) {
          const x = wisps.range(b.left, b.center.x),
            y = wisps.range(b.top, b.bottom)
          const w = wisps.range(0.18, 0.52) * b.width,
            h = w * 0.42
          if (!p.contains([x, y]) || !p.contains([x + w, y - h])) continue
          new paper.Path({
            parent: cloud,
            pathData: `M${x} ${y}q${w * 0.38} ${-h * 1.5} ${w} ${-h}`,
            strokeColor: wisps.pick(['#fffdf798', '#fff8dea6', '#836b852e']),
            strokeWidth: wisps.range(0.35, 1.1),
          }).insertAbove(p)
        }
      }
    }
    for (let j = 0; j < 2; j++)
      for (const p of find(`woods-${j}`).children) {
        if (p.fillColor?.type === 'gradient')
          p.fillColor = wash(p.bounds.top, p.bounds.bottom, j ? '#217665' : '#3762a1', j ? '#063d39' : '#122c62')
      }
    const fields = [
      ['#fff5ed', '#8594bd'],
      ['#70a780', '#0a5347'],
      ['#fff8eb', '#a7afcd'],
      ['#558862', '#063e34'],
      ['#fff6ed', '#c2c6de', '#ece1d9'],
    ]
    fields.forEach((colors, j) => fill(`field-${j}`, wash(309 + 24 * j, j === 4 ? 700 : 350 + 24 * j, ...colors)))
    fill('backwater', wash(410, 484, '#668ac6', '#0e3571'))
    const brook = find('brook')
    const river = brook.children.find((p) => p.fillColor?.type === 'gradient')!
    river.fillColor = wash(529, 704, '#081d40', '#124283', '#12376a')
    const r = random('ripples')
    for (let i = 0; i < 1500; i++) {
      const x = r.range(420, 1000),
        y = r.range(534, 700),
        w = r.range(1, 15)
      if (!river.contains([x - w, y - 3])) continue
      const color =
        Math.sin(x / 39 + y / 21) + r.range(-0.6, 0.6) > 0.32
          ? r.pick(['#eebc79', '#ffedc2', '#cc4c32'])
          : r.pick(['#80b6db', '#062457', '#051641'])
      new paper.Path({
        parent: brook,
        pathData: `M${x - w} ${y}q${w} ${r.range(-2, 2)} ${w * 2} 0`,
        strokeColor:
          color === '#ffedc2' || color === '#eebc79' ? gradient([x - w, y], [x + w, y], ['#cf8324', '#fff3ac', '#e7a349']) : color,
        opacity: r.range(0.12, 0.53),
        strokeWidth: r.range(0.25, 1.35),
      })
      if (color === '#ffedc2' && w > 6) {
        new paper.Path.Ellipse({ parent: brook, center: [x, y], radius: [w * 0.62, 0.87], fillColor: '#ffcf6af2' })
      }
    }
    const meadows = new paper.Group({ name: 'uncovered-banks' })
    meadows.insertBelow(find('drifts'))
    const grass = random('meadows')
    for (const [i, d] of [
      'M-20 421Q53 387 126 416T246 416Q311 391 362 428Q296 442 257 467Q231 503 153 502Q100 496 51 522L-20 530Z',
      'M-10 634C108 612 162 542 260 551S382 521 462 529Q524 539 560 584Q505 562 408 602T274 621Q172 637 173 672L-10 736Z',
      'M139 709Q231 629 338 654C427 670 466 563 564 586Q661 599 733 559Q785 534 849 544Q741 604 635 627L424 713Z',
      'M746 523Q842 489 925 504L1010 478V551Q937 520 874 542Q830 529 746 523Z',
    ].entries()) {
      const patch = new paper.Path({ parent: meadows, name: `meadow-${i}`, pathData: d, strokeColor: '#d5b672', strokeWidth: 1.4 })
      const b = patch.bounds
      patch.fillColor = wash(b.top, b.bottom, '#458059', '#0a5844', '#062f32')
      const edge = random(`bank-${i}`)
      for (let j = 0; j < 430; j++) {
        const p = patch.getPointAt(edge.range(0, patch.length))
        new paper.Path.Ellipse({
          parent: meadows,
          center: p.add([0, edge.range(-3, 3)]),
          radius: [edge.range(1, 8), edge.range(0.4, 2.6)],
          fillColor: edge.pick(['#d7ad5b88', '#fff2d88c', '#1d5c3b99']),
        })
      }
      for (let k = 0; k < 750; k++) {
        const x = grass.range(b.left, b.right),
          y = grass.range(b.top, b.bottom)
        if (patch.contains([x, y]))
          leaf({
            parent: meadows,
            base: [x, y],
            angle: grass.range(-145, -30),
            length: grass.range(2, 10),
            width: grass.range(1, 3),
            fillColor: grass.pick(['#d8b260', '#b3bd70', '#013b37', '#367e56']),
            opacity: grass.range(0.3, 0.8),
          })
      }
    }
    find('drifts').opacity = 0.55
    for (const drift of find('drifts').children)
      drift.fillColor = wash(drift.bounds.top, drift.bounds.bottom, '#fffdf1ba', '#a6acd944', '#656ea000')
    for (const mark of find('sleigh-road').children) {
      if (mark.fillColor?.type === 'gradient') mark.fillColor = wash(390, 620, '#949fc8', '#e5e5f1', '#acb6d6')
    }
    const farm = find('farm')
    for (const wall of farm.children) {
      if (wall.fillColor?.type !== 'gradient') continue
      const base = wall.fillColor.gradient.stops[0]!.color.toCSS(true)
      if (base === '#73341d' || base === '#622c1b')
        wall.fillColor = wash(444, 508, '#62250f', base === '#73341d' ? '#ed7625' : '#cd4a13', '#9c3515')
      if (base === '#fff9eb' && wall.bounds.height > 80)
        wall.fillColor = wash(344, 459, '#fff9eb', '#c0c4db', '#f8eee7', '#fff9ed', '#aaaecb')
    }
    const ornament = new paper.Layer({ name: 'illumination' })
    ornament.insertBelow(find('glaze'))
    const farWillow = find('east-willow').clone({ insert: false })
    farWillow.name = 'grange-willow'
    const root = new paper.Point(218, 484)
    farWillow.scale(-0.64, 0.74, root)
    farWillow.translate(new paper.Point(904, 389).subtract(root))
    farWillow.insertBelow(find('grange'))
    for (const [name, ink] of [
      ['west-willow', '#f2dfbf'],
      ['east-willow', gold],
      ['pear-6', '#d5a159'],
      ['grange-willow', gold],
      ['quince', '#e29d48'],
      ['apple', '#76422b'],
      ['thorn', ivory],
    ] as const) {
      const tree = find(name),
        tips = random(`${name}-buds`)
      const fruit = new paper.Group({ name: `${name}-fruit` })
      fruit.insertAbove(tree)
      for (const path of tree.children) {
        if (!(path instanceof paper.Path)) continue
        if (path.fillColor?.type === 'rgb' && path.fillColor.toCSS(true) !== '#fff9eb') {
          const b = path.bounds
          path.fillColor = new paper.Color(ink)
          if (b.height > 12 && ink !== '#76422b') {
            const axis = path.getPointAt(path.length / 2).subtract(path.firstSegment.point)
            const normal = axis.rotate(90, new paper.Point(0, 0)).normalize(Math.max(2, axis.length * 0.12))
            if (normal.x < 0) normal.length *= -1
            path.fillColor = gradient(b.center.subtract(normal), b.center.add(normal), [
              '#4f2818',
              '#8d4620',
              ink,
              '#ffe3a2',
              '#6d3215',
            ])
          }
        }
        if (!path.strokeColor || path.strokeColor.alpha < 1) continue
        path.strokeColor = new paper.Color(path.fillColor ? '#815331' : ink)
        if (path.fillColor || tips.next() > 0.52) continue
        const center = path.lastSegment.point
        const berry = name === 'quince' || name === 'thorn' || name === 'apple'
        const red = berry || (name === 'east-willow' && center.y < 210 && Math.sin(center.x * 31) > 0)
        const radius = tips.range(0.8, berry ? 4 : 2)
        new paper.Path.Circle({
          parent: fruit,
          center,
          radius,
          fillColor: gradient(
            center.subtract([radius * 0.24, radius * 0.35]),
            center.add([radius * 0.72, radius * 0.36]),
            red ? ['#ffdc89', '#fa4518', '#ae2011'] : ['#fffce1', '#ffce68', '#af6930'],
            true,
          ),
          strokeColor: red ? '#933219' : '#87552b',
          strokeWidth: 0.4,
        })
        new paper.Path.Circle({
          parent: fruit,
          center: center.subtract([radius * 0.24, radius * 0.35]),
          radius: radius * 0.36,
          fillColor: ivory,
        })
      }
    }

    const tones = [
      ['#031f21', '#09523d', '#207254', '#739751'],
      ['#071939', '#102e60', '#224882', '#49699e'],
    ]
    function blade(
      parent: paper.Group,
      base: paper.Point,
      angle: number,
      length: number,
      bend: number,
      fillColor: string,
      edge: string,
      width: number,
    ) {
      const l = leaf({ base, angle, length, width, bend, fillColor, strokeColor: edge, strokeWidth: width * 0.055, parent })
      const tip = l.lastSegment.point
      const mid = base.add(new paper.Point({ angle, length: length * 0.54 }))
      if (length > 13) {
        const across = new paper.Point({ angle: angle + 90, length: width * 0.55 })
        const glint = edge === '#ffdc93' ? '#fff1b2' : new paper.Color(fillColor).add(new paper.Color(0.18, 0.18, 0.12))
        l.fillColor = gradient(mid.subtract(across), mid.add(across), [fillColor, glint, fillColor, fillColor, edge])
      }
      new paper.Path({
        parent,
        pathData: `M${base.x} ${base.y}Q${mid.x} ${mid.y} ${tip.x} ${tip.y}`,
        strokeColor: edge,
        strokeWidth: width * 0.073,
      })
    }
    // Imbricated leaves: a few large crowns at the edges, finer ones near the village.
    for (const [i, [x, y, w, h, t]] of (
      [
        [19, 450, 73, 193, 0],
        [62, 452, 32, 123, 1],
        [143, 427, 30, 97, 0],
        [252, 405, 20, 94, 0],
        [276, 407, 16, 71, 1],
        [402, 367, 15, 81, 0],
        [510, 364, 21, 95, 1],
        [535, 369, 15, 60, 0],
        [630, 360, 26, 79, 0],
        [798, 360, 27, 114, 1],
        [861, 390, 20, 72, 0],
        [944, 417, 32, 109, 0],
        [993, 449, 42, 126, 1],
        [362, 672, 46, 72, 0],
        [411, 671, 36, 55, 1],
        [24, 722, 117, 158, 0],
        [165, 743, 79, 109, 1],
        [987, 732, 105, 146, 0],
        [849, 732, 62, 73, 1],
      ] as const
    ).entries()) {
      // Keep the remaining crowns' seeds after retiring crown 11.
      const name = `crown-${i < 11 ? i : i + 1}`,
        rng = random(name),
        parent = new paper.Group({ name, parent: ornament }),
        colors = tones[t]!
      if (y < 500) {
        parent.insertBelow(find('orchards').firstChild)
        new paper.Path.Ellipse({ parent, center: [x, y + 7], radius: [w * 0.95, 3], fillColor: '#14252160' })
        new paper.Path({
          parent,
          pathData: `M${x - 3} ${y + 8}l2 ${-h * 0.6}l4 ${h * 0.6}Z`,
          fillColor: '#41231e',
          strokeColor: '#382318',
        })
        for (const sign of [-1, 1])
          new paper.Path({ parent, pathData: `M${x} ${y}l${sign * w * 0.67} ${-h * 0.26}`, strokeColor: '#372727', strokeWidth: 2 })
      }
      new paper.Path.Ellipse({
        parent,
        center: [x, y - h * 0.51],
        radius: [w * 0.95, h * 0.45],
        fillColor: gradient([x - w, y], [x + w, y], [colors[0]!, colors[1]!, colors[0]!]),
      })
      const len = Math.max(6, Math.sqrt(w * h) * 0.18)
      for (let j = 0; j < Math.min(460, Math.ceil((w * h * 7) / (len * len))); j++) {
        const f = rng.next(),
          u = rng.range(-1, 1),
          v = Math.sqrt(1 - u * u) * Math.sin(f * Math.PI)
        const a = u * Math.sin(f * Math.PI) ** 0.56
        const p = new paper.Point(x + w * a, y - h + f * h)
        blade(
          parent,
          p,
          -90 + 62 * a + rng.range(-30, 30),
          len * rng.range(0.58, 1.27),
          rng.range(-0.23, 0.23),
          colors[Math.round(rng.range(0, 1.7) + v)]!,
          t === 1 ? '#6685bb' : '#9baf68',
          len * 0.4,
        )
      }
    }
    function floret(parent: paper.Group, center: paper.Point, size: number, red: boolean, turn: number) {
      const n = red ? 9 : 6
      for (let k = 0; k < n; k++) {
        const angle = turn + (k * 360) / n
        const tip = center.add(new paper.Point({ angle, length: size }))
        petal({
          parent,
          base: center,
          angle,
          length: size,
          width: size * (red ? 0.47 : 0.6),
          fullness: 0.84,
          bend: 0.07,
          fillColor: gradient(
            center,
            tip,
            red ? ['#8f1713', ['#ed3012', 0.6], ['#ff9556', 0.78], '#ee3916'] : ['#ba8558', '#fff1cc', '#fffef9', '#e7bc81'],
          ),
          strokeColor: red ? '#ffac57' : '#c69854',
          strokeWidth: size * 0.036,
        })
        new paper.Path.Line({ parent, from: center, to: tip, strokeColor: red ? '#ffb33d' : '#d5a270', strokeWidth: size * 0.036 })
      }
      new paper.Path.Circle({ parent, center, radius: size * 0.28, fillColor: '#9b5223', strokeColor: gold, strokeWidth: size * 0.1 })
      for (let k = 0; k < 8; k++)
        new paper.Path.Circle({
          parent,
          center: center.add(new paper.Point({ length: size * 0.21, angle: k * 45 })),
          radius: size * 0.05,
          fillColor: ivory,
        })
    }
    for (const [i, [x, y, dx, dy, s, red]] of (
      [
        [7, 725, 14, -278, 1.1, 1],
        [29, 721, 118, -151, 1, 0],
        [78, 719, 181, -69, 0.85, 1],
        [211, 727, 123, -117, 0.72, 0],
        [295, 733, 173, -75, 0.88, 1],
        [996, 727, -12, -232, 1.1, 0],
        [974, 732, -112, -147, 1.1, 1],
        [906, 746, -151, -84, 0.85, 0],
        [864, 744, -201, -46, 0.66, 1],
        [-10, 401, 67, -130, 0.72, 0],
      ] as const
    ).entries()) {
      const name = `vine-${i}`,
        rng = random(name),
        parent = new paper.Group({ parent: ornament, name })
      const stem = new paper.Path({
        parent,
        pathData: `M${x} ${y}q${dx * 0.2} ${dy * 0.85} ${dx} ${dy}`,
        strokeColor: gradient([x, y], [x + dx, y + dy], [gold, '#fffad0', '#b77930', '#ffe39c', '#fffbe3', gold]),
        strokeWidth: 3 * s,
      })
      for (let j = 0; j < 14; j++) {
        const f = 0.08 + (0.9 * j) / 14,
          sign = j % 2 ? 1 : -1
        const p = stem.getPointAt(f * stem.length),
          a = stem.getTangentAt(f * stem.length).angle + sign * rng.range(28, 70)
        const length = rng.range(22, 52) * s
        const end = p.add(new paper.Point({ angle: a, length }))
        if (j % 3 === 1 && end.x > 0 && end.x < 1000) {
          new paper.Path.Line({ parent, from: p, to: end, strokeColor: gold, strokeWidth: 1.6 * s })
          floret(parent, end, rng.range(9, 18) * s, !!red, a)
        } else
          blade(
            parent,
            p,
            a,
            length,
            rng.range(-0.3, 0.3),
            rng.pick(['#a76b32', '#7a632d', '#416132', '#c28e43', '#235c41']),
            '#ffdc93',
            length * 0.32,
          )
      }
      floret(parent, stem.lastSegment.point, s * 18, !!red, dx)
    }
    for (const [i, [x, y, s]] of (
      [
        [93, 476, 0.7],
        [216, 485, 0.83],
        [344, 574, 0.8],
        [410, 572, 0.48],
        [523, 577, 0.65],
        [602, 609, 0.82],
        [664, 592, 0.49],
        [818, 531, 0.58],
        [163, 625, 0.88],
        [374, 702, 1.48],
        [560, 712, 1.46],
        [940, 699, 1.63],
        [62, 702, 1.58],
      ] as const
    ).entries()) {
      const name = `spray-${i}`,
        rng = random(name),
        parent = new paper.Group({ name, parent: ornament })
      for (let j = -3; j <= 3; j++) {
        const length = s * rng.range(19, 48),
          a = -90 + j * 18
        const base = new paper.Point(x, y),
          tip = base.add(new paper.Point({ length, angle: a }))
        new paper.Path({
          parent,
          pathData: `M${x} ${y}Q${x} ${y - length * 0.47} ${tip.x} ${tip.y}`,
          strokeColor: '#e1b971',
          strokeWidth: 1.3 * s,
        })
        for (const side of [-1, 1])
          blade(
            parent,
            new paper.Point(x, y - length * 0.21),
            a + side * 29,
            length * 0.46,
            0.19 * side,
            side === 1 ? '#ab782f' : '#33633c',
            '#f1cf82',
            length * 0.17,
          )
        floret(parent, tip, rng.range(3, 6) * s, i % 3 === 1, a)
      }
    }

    // Sample the painted village once. Only the broken brush strokes go into the final SVG.
    const view = new paper.Rectangle(360, 160, 640, 376)
    const svg = paper.project.exportSVG({ asString: true, bounds: view, precision: 2 }) as string
    const pixels = new Resvg(svg).render().pixels
    for (const pool of [river, find('backwater').firstChild]) {
      const near = pool === river
      const name = near ? 'river-reflection' : 'pond-reflection'
      const waves = random(name)
      const mirror = new paper.Group({ name })
      mirror.insertAbove(pool)
      const mask = pool.clone({ insert: false })
      mirror.addChild(mask)
      mask.clipMask = true
      const step = near ? 1.45 : 1
      for (let y = pool.bounds.top; y < pool.bounds.bottom; y += step) {
        const drift = waves.range(-6, 6) + 3 * Math.sin(y * 0.5)
        for (let x = Math.max(408, near ? 395 + (700 - y) * 2.5 : 408); x < (near ? 1000 : 585);) {
          const w = waves.range(3, 11)
          const sx = Math.round(x + w / 2 + drift + waves.range(-4, 4))
          // Keep the farmhouse level, then lower the reflection plane towards the shed.
          const bank = near ? 605 - Math.min(64, Math.max(0, x - 808) * 0.54) : 425
          const sy = Math.round((near ? 530 : 414) - (y - bank) * (near ? 2.65 : 1.65) + waves.range(-3, 3))
          if (view.contains([sx, sy]) && sx < view.right && sy < view.bottom && (near || sy < 417)) {
            const offset = ((sy - view.y) * view.width + sx - view.x) * 4
            const color = new paper.Color(pixels[offset]! / 255, pixels[offset + 1]! / 255, pixels[offset + 2]! / 255)
            new paper.Path({
              parent: mirror,
              pathData: `M${x - 0.4} ${y}q${w * 0.5} ${waves.range(-1, 1)} ${w + 0.8} 0`,
              strokeColor: color,
              strokeWidth: step * waves.range(0.8, 1.55),
              opacity: waves.range(0.43, 0.95) * (near ? 1 : 0.66) * (color.saturation < 0.22 ? 0.68 : 1),
            })
          }
          x += w
        }
      }
    }
  },
} satisfies Artwork
