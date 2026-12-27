// Headless: Crossovers C. Every room builds, opens, gets visitors and reacts to a tap; McCoooKee's
// two jazz sets pop a balloon each and end on the L; the monster line only forms around midnight;
// the Mystery Express stops four times a day and every car turns up over a few weeks; a rat raid
// sets out, hits the nearest food room and comes home with one more piece of loot.
import { ATTRACTIONS, CATEGORIES, FACILITIES, FOOD, SHOP_CAPACITY, SPEND } from '../src/game/defs'
import type { FacilityKind } from '../src/game/defs'
import {
  BALLOONS, CROSSOVER_C_KINDS, JAZZ_SETS, MYSTERY_CARS, MYSTERY_STOPS, RAID_AT, RAID_FOR, balloonsLeft, changeFor, crossCMinute,
  doingTheL, jazzSet, monsterLine, mysteryStop, raidNow, raidTarget, ratStash, startRatRaid, SNACKS,
} from '../src/game/crossover-c'
import { pokeFacility } from '../src/game/poke'
import { afterBuild, isOpen, step } from '../src/game/sim'
import { minuteOfDay, newGame } from '../src/game/state'
import type { Facility, Game } from '../src/game/state'
import { stepStickers } from '../src/game/stickers'
import { SURPRISES } from '../src/game/surprises'
import { checkFacility, paintRun, placeFacility } from '../src/game/world'

const fail = (msg: string) => { console.error(`crossoverccheck FAILED: ${msg}`); process.exit(1) }

const last = CATEGORIES.at(-1)
if (last?.id !== 'crossover') fail(`last tab is ${last?.id}`)
const inTab = Object.values(FACILITIES).filter((d) => d.category === 'crossover').length
if (inTab !== 14) fail(`${inTab} rooms in the Crossovers tab, want 14`)

const CATALOG: Record<string, [number, number, number, number]> = {
  // cost, width, floors, stars
  jazzLounge: [180000, 20, 1, 1],
  snackShop: [90000, 14, 1, 1],
  ratNest: [70000, 12, 1, 1],
  mysteryCar: [260000, 30, 1, 2],
}
for (const k of CROSSOVER_C_KINDS) {
  const d = FACILITIES[k]
  const [cost, w, h, stars] = CATALOG[k]
  if (d.category !== 'crossover' || d.cost !== cost || d.width !== w || d.height !== h || d.stars !== stars)
    fail(`${k} catalog ${d.category} ${d.cost} ${d.width}x${d.height} ${d.stars}★`)
  const commercial = k === 'snackShop' ? FOOD.includes(k) : ATTRACTIONS.includes(k)
  if (!commercial) fail(`${k} is not in ${k === 'snackShop' ? 'FOOD' : 'ATTRACTIONS'}, so nobody will visit`)
  if (!SPEND[k] || !SHOP_CAPACITY[k]) fail(`${k} has no spend or capacity`)
}

const X: Record<string, number> = { jazzLounge: 80, snackShop: 102, ratNest: 118, mysteryCar: 132, fastFood: 164 }

function tower(): { g: Game; rooms: Record<string, Facility> } {
  const g = newGame('sandbox', false)
  paintRun(g, 'lobby', 40, 70, 0)
  paintRun(g, 'floor', 71, 230, 0)
  paintRun(g, 'floor', 60, 199, 1)
  if (!placeFacility(g, 'stairs', 60, 0)) fail(`could not place stairs: ${checkFacility(g, 'stairs', 60, 0).reason}`)
  const rooms: Record<string, Facility> = {}
  for (const k of [...CROSSOVER_C_KINDS, 'fastFood'] as FacilityKind[]) {
    const f = placeFacility(g, k, X[k], 1)
    if (!f) fail(`could not place ${k}: ${checkFacility(g, k, X[k], 1).reason}`)
    rooms[k] = f!
  }
  afterBuild(g)
  for (const k of CROSSOVER_C_KINDS) if (!rooms[k].reachable) fail(`${k} is not reachable from the lobby`)
  return { g, rooms }
}

const { g, rooms } = tower()
const setTime = (h: number) => { g.time = 1440 + h * 60 }
const openAt = (k: FacilityKind, h: number) => { setTime(h); return isOpen(g, rooms[k]) }
if (!openAt('jazzLounge', 20) || !openAt('jazzLounge', 0.5) || openAt('jazzLounge', 12)) fail('lounge hours (5pm–1am)')
if (!openAt('snackShop', 23.75) || !openAt('snackShop', 1.5) || openAt('snackShop', 15)) fail('snack shop is a midnight shop')
if (!openAt('ratNest', 21) || openAt('ratNest', 10)) fail('rat nest hours')
if (!openAt('mysteryCar', 13) || openAt('mysteryCar', 21)) fail('platform hours')

// Jazz: two sets, a balloon each, and each set ends on the L
setTime(19)
if (jazzSet(g) != null || balloonsLeft(g) !== BALLOONS) fail('no set before 8pm, and a full bunch of balloons')
for (const s of JAZZ_SETS) {
  g.time = 1440 + s + 5
  if (jazzSet(g) !== 5 || doingTheL(g)) fail(`set at ${s}`)
  g.time = 1440 + s + 19
  if (!doingTheL(g)) fail(`no L at the end of the set at ${s}`)
}
setTime(23.5)
if (balloonsLeft(g) !== BALLOONS - JAZZ_SETS.length) fail(`balloons left after both sets: ${balloonsLeft(g)}`)
const sounds = new Set<string>()
for (let m = 19 * 60; m < 23 * 60; m++) { g.time = 1440 + m; const s = crossCMinute(g, m); if (s) sounds.add(s) }
for (const s of ['pop', 'jazz', 'boing']) if (!sounds.has(s)) fail(`jazz sets never played ${s}`)

// Monster line: only around midnight, and every price makes whole change from the bill
setTime(21)
if (monsterLine(g, rooms.snackShop).length) fail('monsters in line at 9pm')
setTime(23.75)
const line = monsterLine(g, rooms.snackShop)
if (line.length < 2 || line.length > 4) fail(`monster line ${line.length}`)
for (const s of SNACKS) { const c = changeFor(s.price); if (c.change <= 0 || c.bill - s.price !== c.change) fail(`change for ${s.name}`) }

// Mystery Express: four stops a day, the door opens partway through each, every car turns up in a few weeks
let stopMinutes = 0
const cars = new Set<number>()
for (let d = 1; d <= 21; d++) {
  for (let m = 0; m < 1440; m++) {
    g.time = d * 1440 + m
    const st = mysteryStop(g, rooms.mysteryCar)
    if (!st) continue
    if (d === 1) stopMinutes++
    if (st.phase === 'open') cars.add(st.car)
  }
}
if (stopMinutes !== MYSTERY_STOPS.length * 15) fail(`stop minutes ${stopMinutes}`)
if (cars.size !== MYSTERY_CARS.length) fail(`only saw cars ${[...cars].join(',')} in three weeks`)

// Pokes
setTime(13.5)
CROSSOVER_C_KINDS.forEach((k, i) => {
  const f = rooms[k]
  const fxBefore = g.fx.length
  const sfx = pokeFacility(g, f, 50000 + i * 1000, f.x + 2, f.floor)
  if (!sfx || g.fx.length === fxBefore) fail(`${k} poke did nothing`)
})

// Stickers
stepStickers(g)
for (const id of ['cross-dont-eat-me', 'cross-boo-bucks', 'cross-rats-life', 'cross-mystery-express'])
  if (!g.stickers.includes(id)) fail(`sticker ${id}`)

// Rat raid: registered as a surprise, aims at the nearest food room, comes home with loot
const raid = SURPRISES.find((s) => s.id === 'ratRaid')
if (!raid || raid.weight > 0.4) fail(`ratRaid surprise weight ${raid?.weight}`)
if (!raid!.eligible(g, 1)) fail('ratRaid not eligible with a nest and a food room')
if (raidTarget(g, rooms.ratNest)?.id !== rooms.snackShop.id) fail('raid target is not the nearest food room (the snack shop)')
const before = ratStash(g)
g.time = 2 * 1440 + RAID_AT
startRatRaid(g)
if (!raidNow(g) || raidNow(g)!.food !== rooms.snackShop.id) fail('raid did not start')
for (let i = 0; i < (RAID_FOR + 2) * 10; i++) step(g)
if (raidNow(g)) fail('raid still running')
if (ratStash(g) !== before + 1) fail(`stash ${before} → ${ratStash(g)}`)
if (Math.floor(minuteOfDay(g.time)) < RAID_AT + RAID_FOR) fail('clock')

// Visitors over two days. Pin fires and keep the raid out of it.
const visit = tower()
visit.g.time = 6 * 60
for (let i = 0; i < 2 * 1440 * 10; i++) {
  for (const f of Object.values(visit.rooms)) f.fire = 0
  visit.g.flags.ratRaid = null
  step(visit.g)
}
const out: string[] = []
for (const k of CROSSOVER_C_KINDS) {
  const n = visit.rooms[k].customersYesterday
  out.push(`${k} ${n}`)
  if (n <= 0) fail(`${k} had no visitors yesterday`)
}
console.log(`crossoverccheck ok: ${out.join(', ')}`)
