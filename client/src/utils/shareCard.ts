import type { FinishedWorkout } from '../types'
import { BACK, FRONT, type Shape } from './bodyShapes'
import { formatDuration, formatNumber, formatSet } from './format'
import { muscleLevels, type Region } from './muscles'

/* The image people share after a workout, drawn at story size (9:16). */
const W = 1080
const H = 1920
const SERIF = "'Libre Caslon Text', Georgia, serif"
const SANS = "-apple-system, system-ui, 'Segoe UI', sans-serif"
const CREAM = '#fcf6ec'
const CREAM_2 = 'rgba(252, 246, 236, 0.72)'
const SUN = '#f2b134'

const GROUPS: Record<string, Region[]> = {
  Leg: ['quads', 'adductors', 'glutes', 'hamstrings', 'calves'],
  Back: ['lats', 'upperBack', 'lowerBack', 'traps'],
  Chest: ['chest'],
  Shoulder: ['delts'],
  Arm: ['biceps', 'triceps', 'forearms'],
  Core: ['abs', 'obliques'],
}

/** "Back day", from the main muscles worked. */
export function dayTitle(w: FinishedWorkout) {
  const main = [...muscleLevels(w.muscles.primary, [])].map(([region]) => region)
  const counts = Object.entries(GROUPS)
    .map(([name, regions]) => ({ name, n: main.filter((r) => regions.includes(r)).length, first: main.findIndex((r) => regions.includes(r)) }))
    .filter((g) => g.n > 0)
    .sort((a, b) => b.n - a.n || a.first - b.first)
  if (!counts.length) return w.muscles.primary.length ? 'Cardio day' : 'Workout day'
  return counts.length >= 4 ? 'Full-body day' : `${counts[0].name} day`
}

export function captionIdeas(w: FinishedWorkout) {
  const day = dayTitle(w)
  return [
    `${day}. Crushed it.`,
    ...(w.noEquipment ? ['No gym? No problem.'] : []),
    'كسرت الدنيا النهارده 🔥',
    'Stronger than yesterday.',
  ]
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null) // the card still works without the logo
    img.src = src
  })
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line)
      line = word
    } else line = next
  }
  return [...lines, line]
}

/** Cuts a line that is too long, with an ellipsis. */
function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text
  let cut = text
  while (cut && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1)
  return `${cut.trimEnd()}…`
}

function drawBody(ctx: CanvasRenderingContext2D, shapes: Shape[], levels: Map<Region, 1 | 2>, x: number, y: number, scale: number) {
  const paint = (s: Shape) => {
    const level = s.region ? levels.get(s.region) : undefined
    ctx.fillStyle = level === 2 ? '#c74a26' : level === 1 ? '#d49980' : '#ddd3c2'
    const path = new Path2D(s.d)
    ctx.fill(path)
    ctx.stroke(path)
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.strokeStyle = CREAM
  ctx.lineWidth = 0.9
  for (const s of shapes) {
    paint(s)
    if (!s.mirror) continue
    ctx.save()
    ctx.translate(100, 0)
    ctx.scale(-1, 1)
    paint(s)
    ctx.restore()
  }
  ctx.restore()
}

export async function drawShareCard(w: FinishedWorkout, caption: string, atHome: boolean): Promise<File> {
  const [logo] = await Promise.all([
    loadImage('/brand/vertea-icon-256.png'),
    document.fonts.load(`400 100px ${SERIF}`, caption + 'Vertéa').catch(() => []),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser can’t draw the card')

  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#123c26')
  bg.addColorStop(0.55, '#1f6b41')
  bg.addColorStop(1, '#174c30')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  const text = (value: string, x: number, y: number, font: string, color = CREAM, align: CanvasTextAlign = 'center') => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(value, x, y)
  }

  // Brand and date. Stories cover the top and bottom edges, so nothing sits there.
  if (logo) {
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(80, 130, 84, 84, 20)
    ctx.clip()
    ctx.drawImage(logo, 80, 130, 84, 84)
    ctx.restore()
  }
  text('Vertéa', logo ? 186 : 80, 190, `400 50px ${SERIF}`, CREAM, 'left')
  const date = new Date(w.finishedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
  text(date, W - 80, 188, `500 36px ${SANS}`, CREAM_2, 'right')

  // Caption: as big as fits in two lines.
  let size = 112
  let lines: string[]
  do {
    ctx.font = `400 ${size}px ${SERIF}`
    lines = wrap(ctx, caption, W - 160)
    if (lines.length <= 2 && lines.every((l) => ctx.measureText(l).width <= W - 160)) break
    size -= 6
  } while (size > 40)
  ctx.direction = /[\u0590-\u08ff]/.test(caption) ? 'rtl' : 'ltr'
  const lineHeight = size * 1.18
  const top = 400 - ((lines.length - 1) * lineHeight) / 2 + size * 0.34
  lines.forEach((l, i) => text(l, W / 2, top + i * lineHeight, `400 ${size}px ${SERIF}`))
  ctx.direction = 'ltr'

  ctx.font = `600 34px ${SANS}`
  const sub = fit(ctx, `${atHome ? '🏠 Home workout · ' : ''}${w.dayName}`, W - 160)
  text(sub, W / 2, 590, `600 34px ${SANS}`, SUN)

  // Muscles worked
  ctx.fillStyle = CREAM
  ctx.beginPath()
  ctx.roundRect(80, 640, W - 160, 640, 48)
  ctx.fill()
  const levels = muscleLevels(w.muscles.primary, w.muscles.secondary)
  drawBody(ctx, FRONT, levels, 215, 672, 2.85)
  drawBody(ctx, BACK, levels, 580, 672, 2.85)

  // The big number: kilos when there were weights, reps when there weren't.
  const weighted = w.volumeKg > 0
  const big = formatNumber(weighted ? w.volumeKg : w.reps, 0)
  const unit = weighted ? 'kg lifted' : 'reps'
  ctx.font = `800 150px ${SANS}`
  const bigWidth = ctx.measureText(big).width
  ctx.font = `600 48px ${SANS}`
  const start = (W - bigWidth - 24 - ctx.measureText(unit).width) / 2
  text(big, start, 1440, `800 150px ${SANS}`, CREAM, 'left')
  text(unit, start + bigWidth + 24, 1440, `600 48px ${SANS}`, CREAM_2, 'left')

  const stats = [
    { value: formatDuration(w.durationMin), label: 'TIME' },
    { value: String(w.setCount), label: w.setCount === 1 ? 'SET' : 'SETS' },
    weighted
      ? { value: formatNumber(w.reps, 0), label: 'REPS' }
      : { value: String(w.exerciseIds.length), label: w.exerciseIds.length === 1 ? 'EXERCISE' : 'EXERCISES' },
  ]
  stats.forEach((s, i) => {
    const x = 80 + ((W - 160) / 3) * (i + 0.5)
    text(s.value, x, 1550, `700 54px ${SANS}`)
    text(s.label, x, 1598, `600 26px ${SANS}`, CREAM_2)
  })

  const record = w.records[0]
  if (record) {
    ctx.fillStyle = 'rgba(252, 246, 236, 0.14)'
    ctx.beginPath()
    ctx.roundRect(80, 1650, W - 160, 110, 34)
    ctx.fill()
    const result = formatSet(record)
    text(result, W - 116, 1718, `700 40px ${SANS}`, SUN, 'right')
    const room = W - 160 - 72 - ctx.measureText(result).width - 30
    ctx.font = `600 36px ${SANS}`
    text(fit(ctx, `🏆 ${record.name.replace(/(^|\s)\S/g, (c) => c.toUpperCase())}`, room), 116, 1717, `600 36px ${SANS}`, CREAM, 'left')
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not create the card')
  return new File([blob], 'vertea-workout.png', { type: 'image/png' })
}
