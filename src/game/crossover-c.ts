// Crossovers C: rooms from Don't Eat Me, Boo Bucks, A Rat's Life and Mystery Express.
// (Crossovers A is crossover-a.ts; the first pass is crossover.ts.)
// Characters keep their home-game look and verbs. The jazz sets, the midnight monster rush and the
// Mystery Express stops are daily scheduled beats, worked out from the sim clock, so nothing new
// goes in the save for them. The rat raid is a random surprise, drawn in surprises.ts; it keeps
// its start in g.flags.ratRaid and its haul in g.counters, both ordinary saved fields.
import type { FacilityKind } from './defs'
import { FOOD } from './defs'
import type { Facility, Game } from './state'
import { dayOf, minuteOfDay } from './state'
import type { Sfx } from '../audio'
import { facilitiesOf, fx } from './world'
import { defineSticker } from './stickers'
import { crossHash } from './crossover-a'

export const CROSSOVER_C_KINDS = ['jazzLounge', 'snackShop', 'ratNest', 'mysteryCar'] as const
export type CrossoverCKind = (typeof CROSSOVER_C_KINDS)[number]

export function isCrossoverC(k: FacilityKind): k is CrossoverCKind {
  return (CROSSOVER_C_KINDS as readonly string[]).includes(k)
}

const at = (h: number, m = 0) => h * 60 + m
const mins = (g: Game) => Math.floor(minuteOfDay(g.time))

/** Visitors an hour, before demand and appeal. Busiest at each room's big moment. */
export function crossCPerHour(g: Game, k: CrossoverCKind) {
  const m = mins(g)
  switch (k) {
    case 'jazzLounge': return m >= at(19, 30) && m < at(23) ? 8 : 4
    case 'snackShop': return monsterRush(m) ? 10 : 4
    case 'ratNest': return m >= at(21) ? 5 : 3
    case 'mysteryCar': return MYSTERY_STOPS.some((s) => m >= s - 30 && m < s + STOP_FOR) ? 10 : 3
  }
}

// ---------- McCoooKee's Lounge (Don't Eat Me) ----------

/** He plays two sets a night. A balloon pops to start each one. */
export const JAZZ_SETS = [at(20), at(22, 30)]
export const SET_FOR = 20
/** How many balloons he's holding at the start of the night. One pops at each set. */
export const BALLOONS = 6
/** His own lines, from his game. */
export const MC_LINES = [
  'L! Don\'t. Eat. Me.', 'Rude? YOU\'RE rude.', 'Nobody eats McCoooKee!', 'Made in 1947. Still faster than you.',
  'That\'s an L for you!', 'I was SITTING there!', 'Mmm… no. You\'re not a cookie.',
]

/** Minutes into tonight's set, or null between sets. */
export function jazzSet(g: Game): number | null {
  const m = mins(g)
  for (const s of JAZZ_SETS) if (m >= s && m < s + SET_FOR) return m - s
  return null
}

/** The last two minutes of a set: he stops, puts the L on his forehead, and stares. */
export function doingTheL(g: Game) {
  const t = jazzSet(g)
  return t != null && t >= SET_FOR - 2
}

/** Balloons still tied to his wrist: one pops at each set that has started tonight. A new bunch every morning. */
export function balloonsLeft(g: Game) {
  const m = mins(g)
  if (m < at(6)) return BALLOONS - JAZZ_SETS.length
  return BALLOONS - JAZZ_SETS.filter((s) => m >= s).length
}

// ---------- Midnight Snack Shop (Boo Bucks) ----------

/** The menu, prices as the cart starts them. */
export const SNACKS = [
  { name: 'Cauldron Cocoa', emoji: '☕', price: 5 },
  { name: 'Bone Cookies', emoji: '🍪', price: 3 },
  { name: 'Moon Milk', emoji: '🥛', price: 4 },
  { name: 'Goo Slush', emoji: '🍧', price: 6 },
  { name: 'Red Soup', emoji: '🍲', price: 8 },
  { name: 'Pumpkin Pie', emoji: '🥧', price: 11 },
] as const

/** The night crowd, and what each one always orders. */
export const MONSTERS = [
  { name: 'Boo', fave: 1 },
  { name: 'Rattle', fave: 2 },
  { name: 'Jack', fave: 0 },
  { name: 'Gloop', fave: 3 },
  { name: 'Fang', fave: 4 },
  { name: 'Batsy', fave: 5 },
] as const
export type MonsterName = (typeof MONSTERS)[number]['name']

/** Monsters get hungry at midnight: the line runs 11:30pm to 12:30am every night. */
export function monsterRush(m: number) {
  return m >= at(23, 30) || m < at(0, 30)
}

/** Who's in the monster line right now, front first. Empty outside the rush. */
export function monsterLine(g: Game, f: Facility): number[] {
  const m = mins(g)
  if (!monsterRush(m)) return []
  // the line turns over every four minutes, one monster at a time
  const slot = Math.floor(g.time / 4)
  const n = 2 + (crossHash(f.id, Math.floor(g.time / 30)) % 3)
  return Array.from({ length: n }, (_, i) => (slot + i + f.id) % MONSTERS.length)
}

/** Paying with a big bill: the change for one snack, as a whole number of dollars. */
export function changeFor(price: number) {
  const bill = price <= 5 ? 10 : 20
  return { bill, change: bill - price }
}

// ---------- Rat Nest (A Rat's Life) ----------

/** The rats in the nest: the player's rat and the three from the attic, in their own fur and hats. */
export const RATS = [
  { name: 'You', fur: '#8a6a4f', hat: 'none' },
  { name: 'Nibbles', fur: '#6f7682', hat: 'beanie' },
  { name: 'Scraps', fur: '#4a3324', hat: 'cap' },
  { name: 'Pip', fur: '#e8d7b0', hat: 'bow' },
] as const

/** A raid: sneak out at 1:30am, into a food room, and home with a sack before 2:10. */
export const RAID_AT = at(1, 30)
export const RAID_OUT = 8
export const RAID_BACK = 30
export const RAID_FOR = 40
export const RAID_FOOD = ['🧀', '🍕', '🍪', '🍞', '🍇'] as const

/** The nearest food room a nest can raid, or null. */
export function raidTarget(g: Game, nest: Facility): Facility | null {
  let best: Facility | null = null
  for (const f of g.facilities.values()) {
    if (!FOOD.includes(f.kind) || !f.reachable) continue
    const d = Math.abs(f.floor - nest.floor) * 100 + Math.abs(f.x - nest.x)
    if (!best || d < Math.abs(best.floor - nest.floor) * 100 + Math.abs(best.x - nest.x)) best = f
  }
  return best
}

export function raidPossible(g: Game) {
  return facilitiesOf(g, 'ratNest').some((n) => n.reachable && raidTarget(g, n) != null)
}

/** The surprise: one rat from the first nest heads out for the nearest food room. */
export function startRatRaid(g: Game) {
  const nest = facilitiesOf(g, 'ratNest').find((n) => n.reachable && raidTarget(g, n))
  if (!nest) return
  const food = raidTarget(g, nest)!
  g.flags.ratRaid = { nest: nest.id, food: food.id, start: g.time, done: false }
  fx(g, nest.x + nest.width / 2, nest.floor, '🐀 Shh… a raid!', '#f2a0a8')
}

/** The raid in progress, or null. `t` is sim minutes since it started. */
export function raidNow(g: Game): { nest: number; food: number; t: number; item: string } | null {
  const r = g.flags.ratRaid
  if (!r) return null
  const t = g.time - r.start
  if (t < 0 || t >= RAID_FOR) return null
  return { nest: r.nest, food: r.food, t, item: RAID_FOOD[dayOf(r.start) % RAID_FOOD.length] }
}

/** Everything the rats have brought home so far. */
export function ratStash(g: Game) {
  return g.counters['cross:raids'] ?? 0
}

function raidMinute(g: Game): Sfx | null {
  const r = g.flags.ratRaid
  if (!r || r.done) return null
  const t = Math.round(g.time - r.start)
  const food = g.facilities.get(r.food)
  const nest = g.facilities.get(r.nest)
  if (t === RAID_OUT + 10 && food) {
    fx(g, food.x + food.width / 2, food.floor, 'Hey! Who took the snack?', '#ffcf3a')
    return 'scratch'
  }
  if (t >= RAID_FOR) {
    r.done = true
    if (!nest) return null
    g.counters['cross:raids'] = ratStash(g) + 1
    fx(g, nest.x + nest.width / 2, nest.floor, `${RAID_FOOD[dayOf(r.start) % RAID_FOOD.length]} Home with the loot!`, '#f2a0a8')
    return 'pop'
  }
  return null
}

// ---------- Mystery Express ----------

/** The Mystery Express pulls in four times a day and stops for a quarter hour. */
export const MYSTERY_STOPS = [at(10), at(13), at(16), at(19)]
export const STOP_FOR = 15
const ARRIVE = 3
const DIALS = 3
const LEAVE = 2

export const MYSTERY_CARS = [
  { id: 'toys', title: 'The Toy Car!', emoji: '🎁' },
  { id: 'candy', title: 'The Candy Car!', emoji: '🍬' },
  { id: 'noodle', title: 'Noodle\'s Hat Trick!', emoji: '🧦' },
  { id: 'gus', title: 'Gus the Goat!', emoji: '🐐' },
  { id: 'hush', title: 'Shhh… it\'s Hush!', emoji: '🤫' },
  { id: 'moth', title: 'Mothball!', emoji: '🦋' },
] as const
export type MysteryCar = (typeof MYSTERY_CARS)[number]['id']

export type StopPhase = 'arrive' | 'dials' | 'open' | 'leave'

/** The train at this platform right now, or null when the track is empty. */
export function mysteryStop(g: Game, f: Facility): { phase: StopPhase; t: number; car: number; stop: number } | null {
  const m = minuteOfDay(g.time)
  for (let i = 0; i < MYSTERY_STOPS.length; i++) {
    const s = MYSTERY_STOPS[i]
    if (m < s || m >= s + STOP_FOR) continue
    const t = m - s
    const phase: StopPhase = t < ARRIVE ? 'arrive' : t < ARRIVE + DIALS ? 'dials' : t < STOP_FOR - LEAVE ? 'open' : 'leave'
    const car = crossHash(dayOf(g.time) * 7 + i, f.id) % MYSTERY_CARS.length
    return { phase, t, car, stop: i }
  }
  return null
}

/** Time of the next stop, for the board, as "1pm". */
export function nextStopLabel(g: Game) {
  const m = mins(g)
  const s = MYSTERY_STOPS.find((x) => x + STOP_FOR > m) ?? MYSTERY_STOPS[0]
  const h = Math.floor(s / 60)
  return `${h > 12 ? h - 12 : h}${h >= 12 ? 'pm' : 'am'}`
}

// ---------- every minute ----------

/** Scheduled beats and the raid. Returns a sound for the sim to play, or null. */
export function crossCMinute(g: Game, m: number): Sfx | null {
  let sfx: Sfx | null = raidMinute(g)
  for (const f of g.facilities.values()) {
    if (!f.reachable || f.fire || !isCrossoverC(f.kind)) continue
    const top = f.floor + f.height - 1
    const mid = f.x + f.width / 2
    if (f.kind === 'jazzLounge') {
      for (const s of JAZZ_SETS) {
        if (m === s) { fx(g, mid, top, 'POP! 🎈', '#ff7ab8'); sfx = 'pop' }
        if (m === s + 1 || m === s + 10) sfx = 'jazz'
        if (m === s + SET_FOR - 2) { fx(g, mid, top, 'L! 👆', '#b57a43'); sfx = 'boing' }
      }
    } else if (f.kind === 'snackShop') {
      if (m === at(23, 30)) { fx(g, mid, top, '👻 Monster rush!', '#c084fc'); sfx = 'spooky' }
    } else if (f.kind === 'mysteryCar') {
      for (const s of MYSTERY_STOPS) {
        if (m === s) sfx = 'whistle'
        if (m === s + ARRIVE + DIALS) {
          const st = mysteryStop(g, f)
          if (st) fx(g, mid, top, `${MYSTERY_CARS[st.car].emoji} ${MYSTERY_CARS[st.car].title}`, '#ffcf4a')
          sfx = 'bell'
        }
      }
    }
  }
  return sfx
}

// ---------- pokes ----------

const SNACK_SAYS: Record<MonsterName, string> = {
  Boo: 'Boo! …I mean, cookies please.',
  Rattle: 'Moon Milk. Good for the bones.',
  Jack: 'One hot cocoa, extra hot!',
  Gloop: 'Goo Slush! Glorp!',
  Fang: 'Red Soup. Don\'t ask.',
  Batsy: 'Pumpkin Pie! Eek eek!',
}
const RAT_SAYS = ['*sniff sniff* 🐀', 'Squeak! Got any cheese?', 'Shh! The Grumbletons are asleep.', 'Race you to the attic!']
const MYSTERY_SAYS: Record<MysteryCar, string> = {
  toys: 'Catch the toys before they hit the floor!',
  candy: 'Gold candy is worth 5!',
  noodle: 'Noodle hid the key under a hat!',
  gus: 'Pick the bucket before Gus eats the key!',
  hush: 'Shhh… tiptoe…',
  moth: 'Lantern off! Its wings are glowing!',
}

/** Tap a Crossovers C room. Returns the sound, or null if it isn't one. */
export function crossCPoke(g: Game, f: Facility, _now: number, _tile: number, _floor: number): Sfx | null {
  const top = f.floor + f.height - 1
  const mid = f.x + f.width / 2
  switch (f.kind) {
    case 'jazzLounge':
      fx(g, mid, top, MC_LINES[Math.floor(Math.random() * MC_LINES.length)], '#d9a868')
      return jazzSet(g) != null ? 'jazz' : 'boing'
    case 'snackShop': {
      const line = monsterLine(g, f)
      const who = MONSTERS[line[0] ?? Math.floor(Math.random() * MONSTERS.length)]
      const snack = SNACKS[who.fave]
      const { bill, change } = changeFor(snack.price)
      fx(g, mid, top, `${who.name}: ${SNACK_SAYS[who.name]}`, '#c084fc')
      fx(g, mid, top + 0.5, `${snack.emoji} $${snack.price}, paid $${bill}. Change: $${change}!`, '#ffcf4a')
      return 'cash'
    }
    case 'ratNest':
      fx(g, mid, top, RAT_SAYS[Math.floor(Math.random() * RAT_SAYS.length)], '#f2a0a8')
      return 'scratch'
    case 'mysteryCar': {
      const st = mysteryStop(g, f)
      if (st && st.phase === 'open') fx(g, mid, top, MYSTERY_SAYS[MYSTERY_CARS[st.car].id], '#ffcf4a')
      else if (st) fx(g, mid, top, 'Click… click… CLICK! 🔑', '#ffcf4a')
      else fx(g, mid, top, `Next Mystery Express: ${nextStopLabel(g)} 🚂`, '#ffcf4a')
      return st ? 'click' : 'whistle'
    }
  }
  return null
}

// ---------- stickers ----------

const has = (g: Game, k: FacilityKind) => facilitiesOf(g, k).length > 0

defineSticker({ id: 'cross-dont-eat-me', name: 'Crossover: Don\'t Eat Me', emoji: '🎷', hint: 'Build McCoooKee\'s Lounge', secret: false,
  check: (g) => has(g, 'jazzLounge') })
defineSticker({ id: 'cross-boo-bucks', name: 'Crossover: Boo Bucks', emoji: '👻', hint: 'Build the Midnight Snack Shop', secret: false,
  check: (g) => has(g, 'snackShop') })
defineSticker({ id: 'cross-rats-life', name: 'Crossover: A Rat\'s Life', emoji: '🐀', hint: 'Build a Rat Nest', secret: false,
  check: (g) => has(g, 'ratNest') })
defineSticker({ id: 'cross-mystery-express', name: 'Crossover: Mystery Express', emoji: '🔑', hint: 'Build the Mystery Express Platform', secret: false,
  check: (g) => has(g, 'mysteryCar') })
