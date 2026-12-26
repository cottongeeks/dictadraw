import { crc32 } from 'node:zlib'
import { Resvg } from '@resvg/resvg-js'
import paper from 'paper'
import type { Random } from '../../../src/index.ts'

// Smooth value noise. Warp the coordinates before combing the paint, so
// neighbouring marks sweep in the same direction without repeating a tile.
function field(rng: Random) {
  const table = Float32Array.from({ length: 256 * 256 }, () => rng.range(-1, 1))
  const at = (x: number, y: number) => table[(x & 255) + (y & 255) * 256]!
  const ease = (t: number) => t * t * (3 - 2 * t)
  return (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y)
    const s = ease(x - i), t = ease(y - j)
    return (1 - t) * ((1 - s) * at(i, j) + s * at(i + 1, j))
      + t * ((1 - s) * at(i, j + 1) + s * at(i + 1, j + 1))
  }
}

// A zlib stream of uncompressed blocks. Node's deflate output depends on which
// zlib it was built with (Nix links the system zlib, official builds bundle
// Chromium's fork), so compressing would make the committed SVG differ by machine.
function stored(data: Buffer) {
  const blocks = Math.max(1, Math.ceil(data.length / 0xffff))
  const out = Buffer.alloc(2 + 5 * blocks + data.length + 4)
  out[0] = 0x78
  out[1] = 0x01
  let o = 2
  for (let b = 0; b < blocks; b++) {
    const part = data.subarray(b * 0xffff, (b + 1) * 0xffff)
    out[o] = b === blocks - 1 ? 1 : 0
    out.writeUInt16LE(part.length, o + 1)
    out.writeUInt16LE(part.length ^ 0xffff, o + 3)
    part.copy(out, o + 5)
    o += 5 + part.length
  }
  let s1 = 1, s2 = 0
  for (const byte of data) {
    s1 = (s1 + byte) % 65521
    s2 = (s2 + s1) % 65521
  }
  out.writeUInt32BE(s2 * 65536 + s1, o)
  return out
}

// One byte per pixel describes pigment and coverage. Keeping the surface
// indexed lets the headless renderer embed it without a Canvas dependency.
function png(width: number, height: number, rows: Buffer) {
  function chunk(type: string, data: Buffer) {
    const bytes = Buffer.alloc(12 + data.length)
    bytes.writeUInt32BE(data.length)
    bytes.write(type, 4)
    data.copy(bytes, 8)
    bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4)
    return bytes
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 3
  const colors = Buffer.alloc(256 * 3)
  const alpha = Buffer.alloc(256)
  const pigments = [0x7f290c, 0xffe3c1, 0x100b19, 0xec8a55]
  for (let i = 0; i < 256; i++) {
    colors.writeUIntBE(pigments[i >> 6]!, 3 * i, 3)
    alpha[i] = (i & 63) * 3
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('PLTE', colors), chunk('tRNS', alpha),
    chunk('IDAT', stored(rows)), chunk('IEND', Buffer.alloc(0)),
  ])
}

export function paint(width: number, height: number, rng: Random) {
  // Sample the lightness of the vector underpainting to choose warm flecks
  // in the shadows and chalky ones in the light. No source image is loaded.
  const svg = paper.project.exportSVG({ asString: true, bounds: paper.view.bounds, precision: 2 }) as string
  const pixels = new Resvg(svg).render().pixels
  const noise = field(rng.fork('impasto'))
  const grain = rng.fork('granulation')
  const rows = Buffer.alloc((width + 1) * height)
  const previous = new Float32Array(width)
  const deposits = new Float32Array(width * height)
  for (let y = 0; y < height; y++) {
    let left = 0
    for (let x = 0; x < width; x++) {
      const u = 0.79 * x - 0.61 * y, v = 0.61 * x + 0.79 * y
      const a = u + 8 * noise(x / 12, y / 18) + 2.3 * noise(v / 4, u / 5)
      const b = v + 6 * noise(u / 14, v / 13) + 2.4 * noise(x / 6, y / 7)
      const ridges = Math.abs(noise(a / 17, b / 5.5)) + 0.47 * noise(a / 9, b / 2.7)
      const z = ridges + 0.58 * noise(b / 7, a / 2.7) + 0.16 * noise(x, y)
      const relief = (z - 0.5 * (left + previous[x]!)) * 2.1
      previous[x] = left = z
      const fleck = noise(u / 2.2, v / 1.3) + grain.range(-0.6, 0.6)
      const glaze = noise(u / 35, v / 20) + 0.55 * noise(a / 7, b / 6)
      const mark = relief + 0.65 * fleck + 0.55 * glaze
      deposits[y * width + x] = mark
    }
  }

  // Spread each dab into the nearby fibres and break up the edges with
  // stippling. The denser paint catches light on the crests of the ridges.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const centre = deposits[i]!
      const adjacent = (x > 0 ? deposits[i - 1]! : centre) + (x + 1 < width ? deposits[i + 1]! : centre)
        + (deposits[i - width] ?? centre) + (deposits[i + width] ?? centre)
      const mark = 0.86 * centre + 0.20 * adjacent + grain.range(-0.31, 0.31)
      const light = pixels[4 * i + 1]! / 255
      const dark = light < 0.30
      const pigment = (dark ? 128 : 0) + (mark > 0 ? 64 : 0)
      const amount = dark
        ? (mark > 0 ? 6 * mark ** 2 : -17 * mark)
        : (mark > 0 ? (9 + 8 * light) * mark : -(15 - 6 * light) * mark)
      rows[y * (width + 1) + x + 1] = pigment + Math.min(63, Math.round(amount))
    }
  }
  new paper.Layer({ name: 'surface' })
  new paper.Raster({
    name: 'paint-relief', source: 'data:image/png;base64,' + png(width, height, rows).toString('base64'),
    size: [width, height], position: [width / 2, height / 2],
  })
}
