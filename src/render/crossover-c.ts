// Crossovers C rooms: Don't Eat Me, Boo Bucks, A Rat's Life and Mystery Express, in Sky Tower's
// pixel style. Each character is a small-scale port of its home game's drawing: the hex notes beside
// each one name the function it came from. Walls and furniture are cached painters; characters,
// trains and visitors are drawn live.
import {
  MONSTERS, MYSTERY_CARS, RAID_BACK, RAID_OUT, RATS, SNACKS, balloonsLeft, doingTheL, jazzSet, monsterLine, mysteryStop,
  nextStopLabel, raidNow, ratStash,
} from '../game/crossover-c'
import type { MonsterName, MysteryCar } from '../game/crossover-c'
import { crossHash } from '../game/crossover-a'
import type { Facility, Game } from '../game/state'
import type { DrawPerson, Pen } from './crossover-a'
import { flat, notes, pen, text } from './crossover-a'

type Ctx = CanvasRenderingContext2D
type Look = 'day' | 'night' | 'vacant' | 'dirty'

const visitors = (f: Facility, max: number) => Math.min(f.inside, max)

// ---------------------------------------------------------------- Don't Eat Me
// From dont-eat-me/public/game.js makeMc(): cookie 0xb57a43, chips 0x2e1a0e / 0x1a0e07, belly 0xd9a868,
// snout 0xcf9a5c, eyes 0xf4efe6, hat 0x111111 with a 0x7a1a1a band, the left ear bitten, balloons on
// the right wrist in BALLOONS order. He sits, he stares, and he does the L on his forehead.

const COOKIE = '#b57a43'
const CHIP = '#2e1a0e'
const DARKCHIP = '#1a0e07'
const BALLOON_COLORS = ['#ff7ab8', '#ff9a3a', '#7ad66b', '#4a7aff', '#ff4848', '#5ad6d0']

type McPose = 'stand' | 'dance' | 'sit' | 'L'

/** McCoooKee, feet at (x, y), about 22px tall with his hat. `look` shifts his pupils toward who he's staring at; `glow` lights his eyes. */
function mccookee(q: Pen, x: number, y: number, now: number, pose: McPose, balloons: number, look: number, glow: number) {
  const sit = pose === 'sit'
  const sway = pose === 'dance' ? Math.round(Math.sin(now / 220)) : 0
  const bx = x + sway
  // legs and round feet; sitting puts them out front and drops him onto the stool
  if (sit) {
    q.r(COOKIE, x - 3, y - 4, 7, 2)
    q.r(COOKIE, x + 3, y - 4, 2, 4)
  } else {
    const step = pose === 'dance' ? Math.floor(now / 220) % 2 : 0
    q.r(COOKIE, x - 3, y - 4 - step, 2, 3)
    q.r(COOKIE, x + 1, y - 4, 2, 3)
    q.r(COOKIE, x - 4, y - 1 - step, 3, 1)
    q.r(COOKIE, x + 1, y - 1, 3, 1)
  }
  const dy = sit ? 1 : 0
  // torso: soft and round, a lighter belly, chips all over
  const ty = y - 10 + dy
  q.r(COOKIE, bx - 4, ty, 9, 6)
  q.r('#d9a868', bx - 2, ty + 1, 5, 4)
  for (const [cx, cy, d] of [[-4, 1, 0], [3, 0, 1], [-1, 4, 1], [4, 4, 0], [1, 2, 0]] as const) q.r(d ? DARKCHIP : CHIP, bx + cx, ty + cy, 1, 1)
  // right arm (his right, our right) holds the balloon strings
  q.r(COOKIE, bx + 5, ty + 1, 2, 4)
  // left arm: down, waving to the beat, or up to his forehead for the L
  if (pose === 'L') q.r(COOKIE, bx - 6, ty - 5, 2, 6)
  else if (pose === 'dance') q.r(COOKIE, bx - 6, ty + (Math.floor(now / 440) % 2 ? -2 : 1), 2, 4)
  else q.r(COOKIE, bx - 6, ty + 1, 2, 5)
  // head: round, a few chips, big eyes, a snout
  const hy = ty - 8
  q.r(COOKIE, bx - 5, hy + 1, 11, 6)
  q.r(COOKIE, bx - 4, hy, 9, 8)
  q.r(CHIP, bx - 4, hy + 1, 1, 1)
  q.r(CHIP, bx + 4, hy + 6, 1, 1)
  q.r(DARKCHIP, bx + 3, hy, 1, 1)
  // ears: his left one (our left) got "accidentally" eaten, so it's a stub
  q.r(COOKIE, bx - 6, hy, 1, 2)
  q.r(COOKIE, bx + 5, hy - 1, 2, 2)
  // eyes
  q.r('#f4efe6', bx - 3, hy + 2, 3, 2)
  q.r('#f4efe6', bx + 1, hy + 2, 3, 2)
  const lx = look > 0.3 ? 1 : look < -0.3 ? -1 : 0
  q.r('#111', bx - 2 + lx, hy + 2, 1, 1)
  q.r('#111', bx + 2 + lx, hy + 2, 1, 1)
  if (glow > 0) {
    q.c.globalAlpha = glow * 0.5
    q.r('#fff6d0', bx - 4, hy + 1, 9, 4)
    q.c.globalAlpha = 1
  }
  // snout, nose and jaw
  q.r('#cf9a5c', bx - 1, hy + 4, 4, 2)
  q.r('#111', bx, hy + 4, 2, 1)
  q.r('#a86c38', bx - 1, hy + 6, 4, 1)
  // a little top hat with a red band
  q.r('#111', bx - 2, hy - 1, 7, 1)
  q.r('#111', bx - 1, hy - 4, 5, 3)
  q.r('#7a1a1a', bx - 1, hy - 2, 5, 1)
  // the L, on his forehead: finger up, thumb out
  if (pose === 'L') {
    q.r(COOKIE, bx - 5, hy - 2, 1, 4)
    q.r(COOKIE, bx - 5, hy + 1, 3, 1)
  }
  // balloons on strings from his right wrist, bobbing beside his head
  const hx = bx + 6
  const wrist = ty + 4
  for (let i = 0; i < balloons; i++) {
    const bxx = hx + 1 + (i % 3) * 3 + Math.round(Math.sin(now / 900 + i) * 0.6)
    const top = hy - 4 + Math.floor(i / 3) * 4 + (i % 2)
    q.r('#d8d8d8', bxx, top + 3, 1, Math.max(1, wrist - top - 3))
    q.r(BALLOON_COLORS[i % BALLOON_COLORS.length], bxx - 1, top, 3, 3)
  }
}

/** A balloon popping: a ring of bits flying out. `k` runs 0 to 1. */
function pop(q: Pen, x: number, y: number, k: number, color: string) {
  q.c.globalAlpha = 1 - k
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    q.r(i % 2 ? color : '#fff', x + Math.cos(a) * (2 + k * 7), y + Math.sin(a) * (2 + k * 7), 1, 1)
  }
  q.c.globalAlpha = 1
}

export function paintJazzLounge(c: Ctx, w: number, h: number, _look: Look) {
  const q = flat(c)
  q.r('#2a1410', 0, 0, w, h)
  for (let sx = 3; sx < w; sx += 9) q.r('#331a14', sx, 3, 2, h - 7)
  q.r('#170a08', 0, 0, w, 3)
  q.r('#4a2a18', 0, h - 4, w, 4)
  for (let sx = 0; sx < w; sx += 4) q.r('#3a2012', sx, h - 4, 2, 2)
  // his old stage, with a red curtain and the sign
  q.r('#5c3a1e', 4, h - 6, 52, 2)
  q.r('#7a4f29', 4, h - 7, 52, 1)
  q.r('#7a1a1a', 4, 3, 4, h - 12)
  q.r('#7a1a1a', 52, 3, 4, h - 12)
  q.r('#9a2a2a', 4, 3, 52, 3)
  // the upright piano at the back of the stage
  q.r('#141014', 38, h - 17, 14, 10)
  q.r('#f4efe6', 39, h - 12, 12, 2)
  for (let k = 0; k < 6; k++) q.r('#141014', 40 + k * 2, h - 12, 1, 1)
  // the sign over the bar
  q.r('#3b2414', 76, 5, 46, 9)
  // his stool, because he likes sitting
  q.r('#7a4f29', 60, h - 12, 7, 2)
  q.r('#5c3a1e', 62, h - 10, 2, 6)
  // little tables, each with a cookie on it
  for (const tx of [80, 104, 128]) {
    q.r('#7a4f29', tx, h - 12, 12, 2)
    q.r('#5c3a1e', tx + 5, h - 10, 2, 6)
    q.r('#c98d4a', tx + 4, h - 14, 4, 2)
    q.r('#3b2010', tx + 5, h - 14, 1, 1)
  }
}

function drawJazzLounge(q: Pen, g: Game, f: Facility, sh: number, now: number, person: DrawPerson) {
  text(q, 'COOKIE CORNER', 99, 9.5, 4.5, '#ffcf7a')
  const set = jazzSet(g)
  const inside = visitors(f, 6)
  // the crowd at the tables
  const seats = [86, 98, 110, 122, 134, 146]
  for (let i = 0; i < inside; i++) {
    const bob = set != null && Math.sin(now / 250 + i) > 0.3 ? 1 : 0
    person(q.X(seats[i]), q.Y(sh - 4 - bob), (f.id + i) % 8, 0)
  }
  const balloons = balloonsLeft(g)
  if (set != null) {
    // spotlight, then him on stage
    q.c.globalAlpha = 0.18 + 0.06 * Math.sin(now / 180)
    q.r('#ffd8a0', 18, 6, 22, sh - 14)
    q.c.globalAlpha = 1
    const L = doingTheL(g)
    mccookee(q, 24, sh - 6, now, L ? 'L' : 'dance', balloons, L ? 1 : 0, L ? 0.9 + 0.1 * Math.sin(now / 33) : 0.2)
    if (!L) notes(q, 14, sh - 20, now)
    if (set < 1) pop(q, 33, sh - 25, set, BALLOON_COLORS[balloons % BALLOON_COLORS.length])
    if (L) text(q, 'L!', 12, 9, 6, '#ffcf7a')
  } else {
    // between sets he sits on his stool and stares at whoever's closest
    const nearest = inside > 0 ? 1 : 0
    const glow = Math.floor(now / 1300) % 5 === 0 ? 0.8 : 0.25
    mccookee(q, 63, sh - 9, now, 'sit', balloons, nearest, glow)
  }
}

// ---------------------------------------------------------------- Boo Bucks
// From boo-bucks/public/cast.js (drawBoo, drawRattle, drawJack, drawGloop, drawFang, drawBatsy, drawHoot)
// and game.js cart(): the striped awning, the dark sign, the counter, the wooden wheels.

const CART = '#e2483d'
/** Cocoa, Bone Cookies, Moon Milk, Goo Slush, Red Soup, Pumpkin Pie, as dots on the price tags. */
const SNACK_COLORS = ['#6b3e1f', '#c98d4a', '#f4f4ff', '#6be06b', '#c81e3a', '#f08a24']
const CREAM = '#fff4d9'

function boo(q: Pen, x: number, y: number, now: number) {
  const b = Math.round(Math.sin(now / 330) * 1) - 2
  q.r('#f4f1ff', x - 4, y - 12 + b, 8, 10)
  q.r('#f4f1ff', x - 3, y - 13 + b, 6, 1)
  for (let i = 0; i < 4; i++) q.r('#f4f1ff', x - 4 + i * 2, y - 2 + b + (i % 2), 2, 1)
  q.r('#1d1530', x - 2, y - 10 + b, 1, 2)
  q.r('#1d1530', x + 1, y - 10 + b, 1, 2)
  q.r('#1d1530', x - 1, y - 7 + b, 2, 1)
}
function rattle(q: Pen, x: number, y: number, now: number) {
  const st = Math.floor(now / 170) % 2
  const B = '#f2efe6'
  q.r(B, x - 2 - st, y - 5, 1, 5)
  q.r(B, x + 1 + st, y - 5, 1, 5)
  q.r(B, x, y - 11, 1, 6)
  for (let i = 0; i < 3; i++) q.r(B, x - 2, y - 10 + i * 2, 5, 1)
  q.r(B, x - 4, y - 11 + st, 3, 1)
  q.r(B, x + 2, y - 11 - st + 1, 3, 1)
  q.r(B, x - 2, y - 16, 5, 5)
  q.r('#1b1622', x - 1, y - 15, 1, 1)
  q.r('#1b1622', x + 1, y - 15, 1, 1)
  q.r('#1b1622', x - 1, y - 12, 3, 1)
}
function jack(q: Pen, x: number, y: number, now: number) {
  const st = Math.floor(now / 170) % 2
  q.r('#2b2140', x - 2, y - 4, 1, 4 - st)
  q.r('#2b2140', x + 1, y - 4, 1, 4 - (1 - st))
  q.r('#2b2140', x - 3, y - 9, 6, 5)
  q.r('#f08a24', x - 4, y - 15, 8, 6)
  q.r('#f08a24', x - 3, y - 16, 6, 1)
  q.r('#3d6b2a', x, y - 18, 1, 2)
  q.r('#ffd75e', x - 3, y - 14, 2, 1)
  q.r('#ffd75e', x + 1, y - 14, 2, 1)
  q.r('#ffd75e', x - 2, y - 11, 4, 1)
  q.r('#ffd75e', x - 1, y - 12, 1, 1)
  q.r('#ffd75e', x + 1, y - 12, 1, 1)
}
function gloop(q: Pen, x: number, y: number, now: number) {
  const sq = Math.round(Math.sin(now / 250))
  q.r('#6be06b', x - 5 - sq, y - 6, 10 + sq * 2, 6)
  q.r('#6be06b', x - 4, y - 9 + sq, 8, 3 - sq)
  q.r('#6be06b', x - 2, y - 10 + sq, 4, 1)
  q.r('#9df59d', x - 3, y - 8 + sq, 1, 2)
  q.r('#112233', x - 2, y - 6, 1, 2)
  q.r('#112233', x + 1, y - 6, 1, 2)
  q.r('#112233', x - 1, y - 3, 3, 1)
}
function fang(q: Pen, x: number, y: number, now: number) {
  const sw = Math.round(Math.sin(now / 330))
  q.r('#7a1530', x - 4 - sw, y - 8, 8 + sw * 2, 8)
  q.r('#7a1530', x - 3, y - 12, 6, 4)
  q.r('#1c1424', x - 2, y - 10, 4, 10)
  q.r('#7a1530', x - 4, y - 14, 8, 2)
  q.r('#d9e4f5', x - 2, y - 18, 5, 5)
  q.r('#1c1424', x - 2, y - 19, 5, 1)
  q.r('#1c1424', x, y - 18, 1, 1)
  q.r('#c81e3a', x - 1, y - 16, 1, 1)
  q.r('#c81e3a', x + 1, y - 16, 1, 1)
  q.r('#fff', x - 1, y - 14, 1, 1)
  q.r('#fff', x + 1, y - 14, 1, 1)
}
function batsy(q: Pen, x: number, y: number, now: number) {
  const yy = y - 12 + Math.round(Math.sin(now / 200) * 2)
  const flap = Math.floor(now / 90) % 2
  q.r('#3a2350', x - 7, yy - 3 + flap * 2, 4, 2)
  q.r('#3a2350', x + 3, yy - 3 + flap * 2, 4, 2)
  q.r('#4b2d6b', x - 3, yy - 4, 6, 6)
  q.r('#4b2d6b', x - 3, yy - 6, 1, 2)
  q.r('#4b2d6b', x + 2, yy - 6, 1, 2)
  q.r('#ffe66d', x - 2, yy - 3, 1, 1)
  q.r('#ffe66d', x + 1, yy - 3, 1, 1)
  q.r('#fff', x - 1, yy, 1, 1)
  q.r('#fff', x + 1, yy, 1, 1)
}
const MONSTER_DRAW: Record<MonsterName, (q: Pen, x: number, y: number, now: number) => void> = {
  Boo: boo, Rattle: rattle, Jack: jack, Gloop: gloop, Fang: fang, Batsy: batsy,
}

/** Hoot, the owl in a security guard's cap, keeping watch from the sign. */
function hoot(q: Pen, x: number, y: number, now: number) {
  const blink = Math.sin(now / 1100) > 0.96
  q.r('#8a6a4a', x - 3, y - 7, 6, 7)
  q.r('#6b4f34', x - 4, y - 6, 1, 5)
  q.r('#6b4f34', x + 3, y - 6, 1, 5)
  q.r('#e8d6b8', x - 2, y - 5, 4, 4)
  q.r('#8a6a4a', x - 4, y - 12, 8, 5)
  q.r('#8a6a4a', x - 4, y - 13, 1, 1)
  q.r('#8a6a4a', x + 3, y - 13, 1, 1)
  q.r('#e8d6b8', x - 3, y - 11, 3, 3)
  q.r('#e8d6b8', x, y - 11, 3, 3)
  if (blink) {
    q.r('#3a2a1a', x - 3, y - 10, 3, 1)
    q.r('#3a2a1a', x, y - 10, 3, 1)
  } else {
    q.r('#ffb52e', x - 2, y - 10, 1, 1)
    q.r('#ffb52e', x + 1, y - 10, 1, 1)
  }
  q.r('#e0a030', x - 1, y - 8, 2, 1)
  q.r('#24305e', x - 3, y - 15, 6, 2)
  q.r('#1a2348', x - 4, y - 13, 5, 1)
  q.r('#f5c542', x, y - 15, 1, 1)
  q.r('#e0a030', x - 2, y, 1, 1)
  q.r('#e0a030', x + 1, y, 1, 1)
}

export function paintSnackShop(c: Ctx, w: number, h: number, _look: Look) {
  const q = flat(c)
  q.r('#1c1230', 0, 0, w, h)
  for (let i = 0; i < 18; i++) q.r(i % 3 ? '#4b3d78' : '#fff4d9', (i * 37) % w, 4 + ((i * 13) % 12), 1, 1)
  q.r('#110a1e', 0, 0, w, 3)
  q.r('#2a2040', 0, h - 4, w, 4)
  for (let sx = 0; sx < w; sx += 6) q.r('#352a52', sx, h - 4, 3, 1)
  // the cart: poles, striped awning with scalloped edge, the sign box
  const cx = 8
  q.r('#5a3d27', cx + 2, 10, 1, h - 18)
  q.r('#5a3d27', cx + 39, 10, 1, h - 18)
  for (let i = 0; i < 8; i++) {
    q.r(i % 2 ? CREAM : CART, cx + i * 5 + 1, 9, 5, 3)
    q.r(i % 2 ? CREAM : CART, cx + i * 5 + 2, 12, 3, 1)
  }
  q.r('#2a1b2e', cx, 3, 42, 6)
  // the counter and its ledge
  q.r('#8a5a33', cx, h - 15, 42, 2)
  q.r(CART, cx + 1, h - 13, 40, 7)
  q.r('rgba(0,0,0,.15)', cx + 1, h - 8, 40, 1)
  // wooden wheels
  for (const wx of [cx + 7, cx + 31]) {
    q.r('#2a1b2e', wx - 2, h - 7, 5, 5)
    q.r('#c99a5b', wx - 1, h - 6, 3, 3)
    q.r('#2a1b2e', wx, h - 5, 1, 1)
  }
  // the menu on the counter: little price tags
  for (let i = 0; i < SNACKS.length; i++) {
    q.r(CREAM, cx + 3 + i * 6.3, h - 12, 5, 4)
    q.r(SNACK_COLORS[i], cx + 4.5 + i * 6.3, h - 11, 2, 2)
  }
}

function drawSnackShop(q: Pen, g: Game, f: Facility, sw: number, sh: number, now: number, person: DrawPerson) {
  text(q, 'BOO BUCKS', 29, 6.2, 4.5, '#ffcf4a')
  hoot(q, 47, sh - 15, now)
  // steam off the cocoa on the counter
  for (let i = 0; i < 2; i++) {
    const k = ((now / 1200 + i / 2) % 1)
    q.c.globalAlpha = 0.5 * (1 - k)
    q.r('#e8e0f0', 14 + i * 3 + Math.sin(k * 6) * 1, sh - 17 - k * 6, 1, 2)
  }
  q.c.globalAlpha = 1
  const line = monsterLine(g, f)
  if (line.length) {
    // the monster line, front of the line at the counter
    line.forEach((mi, i) => MONSTER_DRAW[MONSTERS[mi].name](q, 56 + i * 12, sh - 4, now + i * 300))
    // and whatever the front one ordered, floating over the counter
    const fave = MONSTERS[line[0]].fave
    text(q, `$${SNACKS[fave].price}`, 56, sh - 24, 4, '#ffcf4a')
  }
  // tower visitors queue behind the monsters
  const start = 56 + line.length * 12
  for (let i = 0; i < visitors(f, 4); i++) {
    const x = start + i * 8
    if (x > sw - 4) break
    person(q.X(x), q.Y(sh - 4), (f.id + i) % 8, 0)
  }
}

// ---------------------------------------------------------------- A Rat's Life
// From rats-life/public/game.js makeRatMesh(): fur from FURS[0] (0x8a6a4f) and RIVAL_LOOK (Nibbles 0x6f7682
// with a beanie 0x2f9a8a, Scraps 0x4a3324 with a cap 0xd9442b, Pip 0xe8d7b0 with a bow 0xff6fae),
// pink ears, feet and tail 0xf2a0a8, the sack 0xb98b52.

const PINK = '#f2a0a8'

/** A rat side-on, feet at (x, y), facing `dir` (1 = right). `sack` puts the loot bag on its back. */
function rat(q: Pen, x: number, y: number, fur: string, hat: string, dir: 1 | -1, now: number, moving: boolean, sack = false) {
  const X = (dx: number, w: number) => (dir === 1 ? x + dx : x - dx - w)
  const hop = moving ? Math.floor(now / 90) % 2 : 0
  // tail, curling up behind
  const tw = Math.round(Math.sin(now / (moving ? 110 : 400)))
  q.r(PINK, X(-9, 5), y - 2 + tw, 5, 1)
  q.r(PINK, X(-10, 1), y - 3 + tw, 1, 1)
  // body
  q.r(fur, X(-4, 8), y - 5 - hop, 8, 4)
  q.r(fur, X(-3, 6), y - 6 - hop, 6, 1)
  // feet
  q.r(PINK, X(-3, 1), y - 1, 1, 1)
  q.r(PINK, X(2, 1), y - 1, 1, 1)
  // head, ear, eye, nose, whisker
  q.r(fur, X(3, 4), y - 7 - hop, 4, 4)
  q.r(fur, X(6, 2), y - 5 - hop, 2, 2)
  q.r(PINK, X(3, 2), y - 9 - hop, 2, 2)
  q.r('#111', X(5, 1), y - 6 - hop, 1, 1)
  q.r(PINK, X(8, 1), y - 5 - hop, 1, 1)
  q.r('#dddddd', X(7, 2), y - 4 - hop, 2, 1)
  // hat
  if (hat === 'beanie') { q.r('#2f9a8a', X(3, 4), y - 9 - hop, 4, 2); q.r('#fff', X(4, 1), y - 10 - hop, 1, 1) }
  if (hat === 'cap') { q.r('#d9442b', X(3, 4), y - 9 - hop, 4, 2); q.r('#d9442b', X(7, 2), y - 8 - hop, 2, 1) }
  if (hat === 'bow') { q.r('#ff6fae', X(2, 1), y - 9 - hop, 1, 2); q.r('#ff6fae', X(4, 1), y - 9 - hop, 1, 2); q.r('#ff6fae', X(3, 1), y - 8 - hop, 1, 1) }
  if (sack) {
    q.r('#b98b52', X(-3, 5), y - 10 - hop, 5, 5)
    q.r('#8d6335', X(-2, 2), y - 11 - hop, 2, 1)
  }
}

/** One bit of loot in the pile, picked by its index so the pile is the same every frame. */
function loot(q: Pen, i: number, x: number, y: number) {
  switch (i % 5) {
    case 0: q.r('#ffcf3a', x, y - 2, 3, 2); q.r('#d99a12', x + 1, y - 2, 1, 1); return // cheese
    case 1: q.r('#f0c05a', x, y - 2, 3, 2); q.r('#b8312a', x + 1, y - 2, 1, 1); return // pizza
    case 2: q.r('#c98d4a', x, y - 2, 3, 2); q.r('#3b2010', x + 1, y - 2, 1, 1); return // cookie
    case 3: q.r('#c58a3c', x, y - 2, 4, 2); q.r('#f3dfae', x, y - 3, 4, 1); return // bread
    case 4: q.r('#7b3fb0', x, y - 2, 2, 2); q.r('#7b3fb0', x + 1, y - 3, 2, 1); return // grapes
  }
}

export function paintRatNest(c: Ctx, w: number, h: number, _look: Look) {
  const q = flat(c)
  // inside the wall: old boards, a beam, some pink insulation
  q.r('#2a1d14', 0, 0, w, h)
  for (let sx = 0; sx < w; sx += 7) q.r('#33241a', sx, 3, 1, h - 7)
  q.r('#3a2818', 0, 0, w, 4)
  q.r('#4a3420', 0, 4, w, 1)
  for (let i = 0; i < 5; i++) q.r('#d98fa0', 6 + i * 3, 6 + (i % 2), 3, 3)
  q.r('#3a2818', 0, h - 4, w, 4)
  // the hole in the kitchen wall, on the right
  q.r('#0a0604', w - 12, h - 12, 8, 8)
  q.r('#0a0604', w - 11, h - 13, 6, 1)
  // the nest: shredded paper and string
  q.r('#d8c8a0', 10, h - 7, 34, 3)
  q.r('#cbb88a', 12, h - 9, 30, 2)
  for (let i = 0; i < 9; i++) q.r(i % 2 ? '#efe3c2' : '#a8946a', 12 + i * 3, h - 9 + (i % 3), 2, 1)
  q.r('#c9302c', 40, h - 8, 6, 1)
}

function drawRatNest(q: Pen, g: Game, f: Facility, sw: number, sh: number, now: number, person: DrawPerson) {
  // the stash: everything they've ever brought home, piled up (it keeps growing, the pile stops at 14)
  const n = Math.min(14, 3 + ratStash(g))
  for (let i = 0; i < n; i++) loot(q, i, 50 + (i % 7) * 4, sh - 4 - Math.floor(i / 7) * 3)
  const raid = raidNow(g)
  const out = raid && raid.nest === f.id ? raid.t : null
  RATS.forEach((r, i) => {
    if (i === 0 && out != null) {
      // the raider: out the hole, gone, then home with a sack
      if (out < RAID_OUT) {
        const x = 30 + (sw - 38) * (out / RAID_OUT)
        rat(q, x, sh - 4, r.fur, r.hat, 1, now, true)
      } else if (out >= RAID_BACK) {
        const k = (out - RAID_BACK) / 10
        rat(q, sw - 10 - (sw - 40) * Math.min(1, k), sh - 4, r.fur, r.hat, -1, now, k < 1, true)
      }
      return
    }
    // napping and sniffing in the nest; one wanders over to the loot now and then
    const wander = Math.sin(now / 2400 + i * 2.1)
    const x = 16 + i * 8 + (wander > 0.7 ? 6 : 0)
    const dir = (Math.floor(now / 3000 + i) % 2 ? 1 : -1) as 1 | -1
    rat(q, x, sh - 7, r.fur, r.hat, dir, now + i * 500, wander > 0.7)
  })
  // a visitor or two peeking in at the hole end
  for (let i = 0; i < visitors(f, 2); i++) person(q.X(sw - 20 - i * 7), q.Y(sh - 4), (f.id + i) % 8, 0)
}

/** The raid, seen from the food room it's raiding: in along the floor, grab, and back out. */
export function drawRaidVisit(c: Ctx, g: Game, f: Facility, p: { x: number; y: number }, w: number, h: number, z: number, now: number) {
  const raid = raidNow(g)
  if (!raid || raid.food !== f.id || raid.t < RAID_OUT || raid.t >= RAID_BACK) return
  const q = pen(c, p, z)
  const sw = w / z
  const sh = h / z
  const k = (raid.t - RAID_OUT) / (RAID_BACK - RAID_OUT)
  const r = RATS[0]
  if (k < 0.45) rat(q, sw - 4 - (sw / 2) * (k / 0.45), sh - 2, r.fur, r.hat, -1, now, true)
  else if (k < 0.55) {
    rat(q, sw / 2 - 4, sh - 2, r.fur, r.hat, -1, now, false)
    text(q, raid.item === '🧀' ? 'nom' : 'grab!', sw / 2, sh - 14, 4, '#ffcf3a')
  } else rat(q, sw / 2 + (sw / 2) * ((k - 0.55) / 0.45), sh - 2, r.fur, r.hat, 1, now, true, true)
}

// ---------------------------------------------------------------- Mystery Express
// From mystery-express/public/index.html: drawTrain() (engine 0x1d2a44 / 0x22324f with gold bands,
// lit windows 0xffd27a, headlamp 0xfff2b0, cowcatcher 0x8a2020, caboose 0xa82a2a), drawCar() (CAR_COL,
// the "?" door 0x4a2e20 with a gold lock that goes green), and the six cars' riders: drawNoodle,
// drawGus, drawHush, drawMoth, and the toy and candy presents.

const CAR_COL = ['#1f6b45', '#7a2534', '#24406e']

function wheel(q: Pen, x: number, y: number, spin: number) {
  q.r('#222', x - 2, y - 4, 5, 5)
  const s = Math.floor(spin) % 2
  q.r('#888', x - 2 + s * 2, y - 2, 1, 1)
  q.r('#888', x + 2 - s * 2, y - 2, 1, 1)
  q.r('#888', x, y - 2, 1, 1)
}

function noodle(q: Pen, x: number, y: number, now: number, rise: number) {
  q.r('#7b3fc4', x - 5, y - 6, 10, 6)
  q.r('#ffcf4a', x - 3, y - 4, 1, 1)
  q.r('#ffcf4a', x, y - 4, 1, 1)
  q.r('#ffcf4a', x + 3, y - 4, 1, 1)
  const hgt = Math.round(4 + rise * 5 + Math.sin(now / 160) * 1)
  for (let i = 0; i < hgt; i++) q.r(i % 2 ? '#fff' : '#e8473c', x - 2, y - 7 - i, 4, 1)
  const hy = y - 7 - hgt
  q.r('#e8473c', x - 4, hy - 5, 8, 6)
  q.r('#3a7bd5', x - 3, hy - 4, 2, 2)
  q.r('#ffcf4a', x + 1, hy - 4, 2, 2)
  q.r('#5a1020', x - 1, hy - 1, 4, 1 + (Math.floor(now / 200) % 2))
  for (let i = 0; i < 3; i++) q.r('#ffcf4a', x - 3 + i * 2, hy - 6 - (i % 2), 1, 1)
}
function gus(q: Pen, x: number, y: number, now: number) {
  q.r('#e9e4da', x - 4, y - 8, 11, 5)
  for (const lx of [-3, 0, 3, 5]) { q.r('#d6cfc1', x + lx, y - 3, 1, 2); q.r('#4a3a30', x + lx, y - 1, 1, 1) }
  q.r('#f2eee6', x - 8, y - 12, 5, 5)
  q.r('#8a7a62', x - 7, y - 14, 1, 2)
  q.r('#8a7a62', x - 5, y - 14, 1, 2)
  q.r('#fff', x - 7, y - 11, 2, 1)
  q.r('#1b1430', x - 7, y - 11, 1, 1)
  const chew = Math.floor(now / 150) % 2
  q.r('#f7d9cf', x - 9, y - 8 + chew, 3, 1)
  q.r('#cfc7b8', x - 8, y - 7, 1, 2)
}
function hush(q: Pen, x: number, y: number, now: number) {
  const b = Math.round(Math.sin(now / 500))
  q.c.globalAlpha = 0.93
  q.r('#8c86b8', x - 4, y - 12 + b, 8, 12)
  q.r('#8c86b8', x - 5, y - 4 + b, 10, 4)
  q.c.globalAlpha = 1
  q.r('#3c3a6e', x - 4, y - 7 + b, 8, 1)
  q.r('#ffcf4a', x, y - 7 + b, 1, 1)
  q.r('#a49ed0', x - 3, y - 17 + b, 6, 5)
  q.r('#2b2a5a', x - 3, y - 20 + b, 6, 3)
  q.r('#2b2a5a', x - 4, y - 18 + b, 8, 1)
  q.r('#ffcf4a', x, y - 19 + b, 1, 1)
  // his eyes open only now and then; "Shhh"
  if (Math.floor(now / 1500) % 3 === 0) {
    q.r('#effffb', x - 2, y - 15 + b, 1, 2)
    q.r('#effffb', x + 1, y - 15 + b, 1, 2)
  } else q.r('#8c86b8', x - 2, y - 14 + b, 4, 1)
}
function moth(q: Pen, x: number, y: number, now: number) {
  const glow = Math.sin(now / 700) > 0.4
  const f = Math.abs(Math.sin(now / (glow ? 40 : 90)))
  const wy = y - 10
  if (glow) {
    q.c.globalAlpha = 0.3
    q.r('#ff963c', x - 10, wy - 8, 20, 16)
    q.c.globalAlpha = 1
  }
  for (const s of [-1, 1]) {
    const ww = Math.round(4 + f * 3)
    q.r(glow ? '#e8a06a' : '#bfa98a', s === 1 ? x + 1 : x - 1 - ww, wy - 4, ww, 5)
    q.r(glow ? '#d98a55' : '#a8916f', s === 1 ? x + 1 : x - ww, wy + 1, ww - 1, 3)
    q.r('#f6ecd8', s === 1 ? x + 3 : x - 5, wy - 3, 2, 2)
    q.r('#3b2f2a', s === 1 ? x + 3 : x - 4, wy - 2, 1, 1)
  }
  q.r('#e8dcc4', x - 1, wy - 3, 2, 8)
  q.r('#f2e8d4', x - 2, wy - 6, 4, 3)
  q.r('#1b1430', x - 1, wy - 5, 1, 1)
  q.r('#1b1430', x + 1, wy - 5, 1, 1)
  q.r('#7a6248', x - 3, wy - 8, 1, 2)
  q.r('#7a6248', x + 2, wy - 8, 1, 2)
}
const CONFETTI = ['#ff5d8f', '#ffcf4a', '#62e08f', '#5fb8ff', '#c38bff', '#fff']
/** The present bursts and its toys or candies fly up and tumble down. */
function present(q: Pen, x: number, y: number, now: number, candy: boolean, open: number) {
  q.r('#c38bff', x - 4, y - 7, 8, 7)
  q.r('#ffcf4a', x - 1, y - 7, 2, 7)
  if (open < 0.1) { q.r('#ff5d8f', x - 5, y - 9, 10, 2); return }
  for (let i = 0; i < 7; i++) {
    const k = ((now / 1400 + i / 7) % 1)
    const px = x + Math.sin(i * 2.3) * 10 * k
    const py = y - 9 - Math.sin(k * Math.PI) * 14
    const col = CONFETTI[i % CONFETTI.length]
    if (candy) { q.r('#fff', px, py + 2, 1, 2); q.r(i === 3 ? '#ffd700' : col, px - 1, py, 3, 2) }
    else q.r(col, px - 1, py - 1, 2 + (i % 2), 2)
  }
}
function rider(q: Pen, id: MysteryCar, x: number, y: number, now: number, open: number) {
  switch (id) {
    case 'toys': return present(q, x, y, now, false, open)
    case 'candy': return present(q, x, y, now, true, open)
    case 'noodle': return noodle(q, x, y, now, open)
    case 'gus': return gus(q, x, y, now)
    case 'hush': return hush(q, x, y, now)
    case 'moth': return moth(q, x, y, now)
  }
}

/** Engine, the mystery car and the caboose, with the car's door at `doorX` in room units. */
function mysteryTrain(q: Pen, doorX: number, y: number, now: number, color: string, phase: string, t: number, car: MysteryCar) {
  const spin = now / 120
  // caboose behind (left), car in the middle, engine in front (right)
  const cab = doorX - 50
  q.r('#8a1f1f', cab + 6, y - 24, 10, 4)
  q.r('#ffd27a', cab + 8, y - 23, 2, 2)
  q.r('#ffd27a', cab + 12, y - 23, 2, 2)
  q.r('#a82a2a', cab, y - 20, 24, 15)
  q.r('#5a1010', cab, y - 20, 24, 1)
  q.r('#5a1414', cab + 9, y - 16, 6, 10)
  wheel(q, cab + 5, y - 1, spin)
  wheel(q, cab + 19, y - 1, spin)
  q.r('#111a2a', cab + 24, y - 8, 3, 1)
  // the mystery car
  const cx = doorX - 22
  q.r('#111a2a', cx - 1, y - 24, 46, 2)
  q.r(color, cx, y - 22, 44, 17)
  q.r('#0d1424', cx, y - 6, 44, 1)
  for (const wx of [cx + 3, cx + 35]) q.r(phase === 'open' ? '#ffd27a' : '#2a2440', wx, y - 19, 6, 6)
  const open = phase === 'open'
  q.r(open ? '#3a2e5a' : '#4a2e20', doorX - 5, y - 19, 10, 13)
  q.r('#c9a24a', doorX - 5, y - 19, 10, 1)
  q.r('#c9a24a', doorX - 5, y - 19, 1, 13)
  q.r('#c9a24a', doorX + 4, y - 19, 1, 13)
  if (!open) text(q, '?', doorX, y - 14, 7, '#ffcf4a')
  q.r(open ? '#62e08f' : '#c9a24a', doorX - 2, y - 9, 4, 3)
  wheel(q, cx + 7, y - 1, spin)
  wheel(q, cx + 37, y - 1, spin)
  q.r('#111a2a', cx + 44, y - 8, 3, 1)
  // the engine
  const ex = cx + 47
  q.r('#0d1424', ex - 1, y - 26, 16, 2)
  q.r('#1d2a44', ex, y - 24, 14, 19)
  q.r('#ffd27a', ex + 2, y - 21, 4, 4)
  q.r('#ffd27a', ex + 8, y - 21, 4, 4)
  q.r('#22324f', ex + 14, y - 17, 20, 12)
  for (let i = 0; i < 3; i++) q.r('#c9a24a', ex + 18 + i * 5, y - 17, 1, 12)
  q.r('#0d1424', ex + 26, y - 25, 4, 8)
  q.r('#0d1424', ex + 25, y - 26, 6, 2)
  q.r('#fff2b0', ex + 33, y - 13, 2, 3)
  q.r('#8a2020', ex + 33, y - 5, 3, 4)
  wheel(q, ex + 5, y - 1, spin)
  wheel(q, ex + 13, y - 1, spin)
  wheel(q, ex + 24, y - 1, spin)
  // steam
  for (let i = 0; i < 3; i++) {
    const k = ((now / 900 + i / 3) % 1)
    q.c.globalAlpha = 0.4 * (1 - k)
    q.r('#c8c8dc', ex + 27 - k * 14, y - 28 - k * 6, 3 + k * 3, 2 + k * 2)
  }
  q.c.globalAlpha = 1
  if (open) rider(q, car, doorX, y - 6, now, Math.min(1, (t - 6) / 1.5))
}

export function paintMysteryCar(c: Ctx, w: number, h: number, _look: Look) {
  const q = flat(c)
  q.r('#141831', 0, 0, w, h)
  // a long window on the night: stars and a moon
  q.r('#0b1030', 66, 5, w - 72, 14)
  for (let i = 0; i < 22; i++) q.r('#fff', 68 + ((i * 41) % (w - 76)), 6 + ((i * 7) % 12), 1, 1)
  q.r('#fff6d8', w - 16, 7, 5, 5)
  q.r('#e8ddb5', w - 15, 8, 1, 1)
  q.r('#0d0f1c', 0, 0, w, 3)
  // the platform on the left, the track along the bottom
  q.r('#2c2457', 0, h - 6, 62, 6)
  q.r('#c9a24a', 0, h - 6, 62, 1)
  q.r('#0d0f1c', 62, h - 4, w - 62, 4)
  for (let sx = 62; sx < w; sx += 6) q.r('#2a2018', sx, h - 3, 3, 2)
  q.r('#3a2e28', 62, h - 4, w - 62, 1)
  // the departures board and a bench
  q.r('#0d1424', 6, 4, 44, 12)
  q.r('#c9a24a', 6, 4, 44, 1)
  q.r('#5a3d27', 8, h - 12, 18, 2)
  q.r('#3b2414', 9, h - 10, 1, 4)
  q.r('#3b2414', 24, h - 10, 1, 4)
}

function drawMysteryCar(q: Pen, g: Game, f: Facility, sw: number, sh: number, now: number, person: DrawPerson) {
  const st = mysteryStop(g, f)
  text(q, 'MYSTERY EXPRESS', 28, 7.5, 4, '#ffcf4a')
  // the board shows the lock being cracked, one dial clicking in at a time
  let board = `NEXT ${nextStopLabel(g)}`
  if (st?.phase === 'arrive') board = 'NOW: ????'
  else if (st?.phase === 'dials') {
    const digits = [0, 1, 2].map((i) => (st.t - 3 >= (i + 1) * 0.9 ? String((crossHash(f.id + i, st.stop) % 9) + 1) : String(Math.floor(now / 60 + i * 3) % 10)))
    board = `LOCK ${digits.join(' ')}`
  } else if (st) board = 'DOOR OPEN!'
  text(q, board, 28, 12.5, 4, st ? '#62e08f' : '#ffe7a0')
  // riders waiting on the platform cheer when a door opens
  const k = visitors(f, 6)
  for (let i = 0; i < k; i++) {
    const cheer = st?.phase === 'open' && Math.sin(now / 160 + i) > 0 ? 1 : 0
    person(q.X(30 + i * 5), q.Y(sh - 6 - cheer), (f.id + i) % 8, 0)
  }
  if (!st) return
  // the train slides in from the right, stops with the door in the middle of the track, then pulls out left
  const stopX = 62 + (sw - 62) / 2
  let doorX = stopX
  if (st.phase === 'arrive') {
    const k2 = st.t / 3
    doorX = stopX + (1 - (1 - (1 - k2) * (1 - k2))) * (sw - stopX + 80)
  } else if (st.phase === 'leave') {
    const k2 = (st.t - 13) / 2
    doorX = stopX - k2 * k2 * (stopX + 100)
  }
  const car = MYSTERY_CARS[st.car]
  q.c.save()
  q.c.beginPath()
  q.c.rect(q.X(62), q.Y(0), (sw - 62) * q.z, sh * q.z)
  q.c.clip()
  mysteryTrain(q, doorX, sh - 3, now, CAR_COL[(st.stop + crossHash(f.id, 3)) % CAR_COL.length], st.phase, st.t, car.id)
  q.c.restore()
}

// ---------------------------------------------------------------- dispatch

/** Live layers for a Crossovers C room, over its cached painter. */
export function drawCrossoverC(
  c: Ctx, g: Game, f: Facility, p: { x: number; y: number }, w: number, h: number, z: number, now: number, person: DrawPerson,
) {
  const q = pen(c, p, z)
  const sw = w / z
  const sh = h / z
  switch (f.kind) {
    case 'jazzLounge': return drawJazzLounge(q, g, f, sh, now, person)
    case 'snackShop': return drawSnackShop(q, g, f, sw, sh, now, person)
    case 'ratNest': return drawRatNest(q, g, f, sw, sh, now, person)
    case 'mysteryCar': return drawMysteryCar(q, g, f, sw, sh, now, person)
  }
}
