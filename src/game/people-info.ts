// Friendly names and thoughts for the people in the tower.
import { FACILITIES } from './defs'
import type { Game, Person } from './state'
import { floorLabel } from './state'
import { COSTUMES } from './holidays'

const FIRST = ['Ava', 'Ben', 'Cleo', 'Dev', 'Ella', 'Finn', 'Gus', 'Hana', 'Ivy', 'Jack', 'Kai', 'Lila', 'Max', 'Nia', 'Owen', 'Pia', 'Quinn', 'Rosa', 'Sam', 'Tess', 'Uma', 'Vic', 'Wes', 'Xena', 'Yuki', 'Zed', 'Mo', 'Lou', 'June', 'Otto', 'Bea', 'Raj', 'Luz', 'Theo', 'Mila', 'Ezra', 'Nora', 'Leo', 'Ines', 'Hugo']
const LAST = ['Apple', 'Brooks', 'Chen', 'Diaz', 'Evans', 'Fox', 'Garcia', 'Hill', 'Ito', 'Jones', 'Kim', 'Lopez', 'Moss', 'Nguyen', 'Ortiz', 'Park', 'Reed', 'Singh', 'Tran', 'Vega', 'Wolfe', 'Young']

export function personName(p: Person) {
  if (p.kind === 'vip') return 'Sir Reginald Fancypants'
  return `${FIRST[p.id % FIRST.length]} ${LAST[(p.id * 7) % LAST.length]}`
}

export function personRole(g: Game, p: Person) {
  const home = g.facilities.get(p.home)
  const where = home ? ` · ${floorLabel(home.floor)}` : ''
  switch (p.kind) {
    case 'worker': return `Office worker${where}`
    case 'resident': return `Lives in the condo${where}`
    case 'guest': return `Hotel guest${where}`
    case 'vip': return `Very Important Person${where}`
    case 'visitor': return p.costume !== undefined ? `Trick-or-treater (${COSTUMES[p.costume % COSTUMES.length]})` : 'Visitor'
    case 'maid': return 'Housekeeper'
    case 'guard': return 'Security guard'
  }
}

export function personDoing(g: Game, p: Person) {
  const dest = g.facilities.get(p.goalFac)
  const destName = dest ? FACILITIES[dest.kind].name.toLowerCase() : ''
  if (p.state === 'waiting') return `Waiting for the elevator (${Math.round(p.wait / 10)} min)`
  if (p.state === 'riding') return partyRider(g, p) ? 'Dancing in the Party Elevator! 🪩' : 'Riding the elevator'
  if (p.state === 'climbing') {
    const c = g.facilities.get(p.legs[p.leg]?.via ?? 0)
    return c?.kind === 'megaSlide' ? 'Whooshing down the Mega Slide! 🛝' : c?.kind === 'firePole' ? 'Sliding down the fireman pole! 🚒' : c?.kind === 'escalator' ? 'Riding the escalator' : 'Taking the stairs'
  }
  if (p.state === 'inside' && p.purpose === 'train') return 'Waiting on the platform for the train 🚇'
  if (p.state === 'inside') {
    const at = g.facilities.get(p.at)
    return at ? `Inside the ${FACILITIES[at.kind].name.toLowerCase()}` : 'Hanging out'
  }
  if (p.state === 'off') return 'Out of the building'
  switch (p.purpose) {
    case 'work': return 'Heading to work'
    case 'home': return p.kind === 'guest' || p.kind === 'vip' ? 'Going to their room' : 'Going home'
    case 'exit': return 'Leaving the tower'
    case 'shop': return `Going to the ${destName}`
    case 'trick': return 'Trick-or-treating! 🍬'
    case 'clean': return 'Off to clean a hotel room'
    case 'fire': return 'Rushing to put out a fire!'
    case 'search': case 'sweep': return 'Searching for the bomb!'
    case 'post': return 'Heading back to the office'
    default: return 'Walking'
  }
}

const PET_NAMES = ['Biscuit', 'Pickles', 'Waffles', 'Noodle', 'Sprinkles', 'Captain Fluff', 'Meatball', 'Pepper', 'Taco', 'Sir Barksalot', 'Mittens', 'Bean']

/** Some residents and visitors bring a pet along. */
export function hasPet(p: Person): 'dog' | 'cat' | null {
  if ((p.kind !== 'resident' && p.kind !== 'visitor') || p.id % 5 !== 0) return null
  return p.id % 10 === 0 ? 'cat' : 'dog'
}

export function petLine(p: Person) {
  const pet = hasPet(p)
  if (!pet) return ''
  return `${pet === 'dog' ? '🐶' : '🐱'} With their ${pet} ${PET_NAMES[Math.floor(p.id / 5) % PET_NAMES.length]}`
}

const FUN_THOUGHTS: Partial<Record<string, string[]>> = {
  iceCream: ['Sprinkles! EXTRA sprinkles! 🍦', 'Two scoops. No, THREE scoops!', 'Mint chocolate chip, here I come!'],
  arcade: ['I\'m gonna beat the high score! 🕹️', 'I WILL win that plushie from the claw machine.', 'Got my lucky quarters!'],
  pool: ['CANNONBALL!!! 🏊', 'Last one in is a rotten egg!', 'I hope the water\'s warm…'],
  aquarium: ['I hope I see the shark! 🦈', 'Do fish ever get thirsty?', 'Finding all the fish!'],
  hauntedHouse: ['I\'m not scared… 👻', 'Was that a ghost?!', 'I am a little bit scared.'],
  dinoMuseum: ['RAWR! 🦖', 'T-Rex has such tiny arms!', 'Are there real dinosaur bones?!'],
  rocketPad: ['To the moon! 🌕', '3… 2… 1… BLAST OFF!', 'I want to be an astronaut!'],
  cinema: ['Popcorn time! 🍿'],
  fastFood: ['Burger, fries, and a shake! 🍔'],
  pizza: ['Extra cheese, please! 🍕', 'Pepperoni is the best topping. Fact.', 'Did you see that guy spin the dough?!'],
  tacos: ['Taco time! 🌮', 'Three tacos. Maybe four.', 'Extra guac!'],
  sushi: ['I\'m grabbing every plate that goes by! 🍣', 'Can I use chopsticks? Let\'s find out.', 'The plates ride a train!'],
  donuts: ['Sprinkle donut, obviously. 🍩', 'Just one donut. Okay, two.', 'Donut worry, be happy!'],
  pancakes: ['Pancakes with SO much syrup 🥞', 'A stack taller than me!', 'Best breakfast ever.'],
  market: ['I want one of EVERYTHING', 'Which stand first?', 'The dumplings smell SO good'],
  bookstore: ['A new dragon book! 🐉', 'I want to pet the shop cat.', 'Just ONE more chapter…'],
  library: ['Shhh… reading time 📖', 'I\'m going to read ALL the books.', 'Story time is the best time!'],
  trampoline: ['Watch me do a FLIP! 🤸', 'Higher! HIGHER!', 'Into the foam pit!'],
  climbing: ['Zip line, here I come! 🪂', 'I\'m gonna ring that bell! 🧗', 'Don\'t look down… okay I looked down.', 'Spider-climber, go!'],
  miniGolf: ['Hole in one, here I come! ⛳', 'Through the windmill… NOW!', 'It\'s all in the wrist.'],
  bowling: ['STRIKE! 🎳', 'Bumpers up, please.', 'I picked the sparkly ball.'],
  rollerRink: ['Wheee! 🛼', 'I can skate backwards!', 'Don\'t fall, don\'t fall…'],
  candy: ['Don\'t tell my dentist! 🍭', 'The biggest lollipop they have!', 'Gummy worms! Gummy bears!'],
  rainforest: ['Can I find the blue one?', 'It\'s so misty in here!', 'That frog is staring at me 👀'],
  playground: ['Swings first!', 'Last one up is a rotten egg', 'I can see my house from here!'],
  concertHall: ['ENCORE! ENCORE!', 'I got front row!', 'The drummer is SO loud', 'Cats can play jazz??'],
  disco: ['Watch my moves!', 'I\'m doing the robot 🤖', 'My feet are tired but I can\'t stop'],
  doorHall: ['Which door is next?', 'Did that door just MOVE?', 'Shh, Grumble is napping'],
  karaoke: ['My turn on the mic! 🎤', 'Crooner is the best', 'I only know the chorus'],
  mortimerShop: ['I need a lucky sock 🧦', 'Mmmph! (That\'s Mortimer for hi)', 'Batteries! I knew it'],
  lightsOutHall: ['Where\'s Giggles?', 'Point the flashlight over there! 🔦', 'I heard a giggle…'],
  lampHall: ['The lamps are swinging…', 'If they flicker, HIDE', 'That was close!'],
  mathWorkshop: ['Sawdust everywhere!', 'He\'s hammering so fast 🔨', 'I want to measure stuff'],
  jazzLounge: ['Is he… staring at me?', 'Don\'t pop the balloons!', 'This jazz is SO smooth 🎷', 'He did the L at me!'],
  snackShop: ['Bone Cookies! 🍪', 'A ghost is in line behind me', 'Goo Slush is the best'],
  ratNest: ['A rat in a beanie!', 'Look at all that loot 🧀', 'Where do they get the cheese?'],
  mysteryCar: ['What\'s in the car?', 'I want to crack the lock 🔑', 'I hope it\'s the candy car'],
}

const PARTY_THOUGHTS = ['This is the BEST elevator', 'I rode it three times on purpose']

function partyRider(g: Game, p: Person) {
  if (p.state !== 'riding') return false
  for (const s of g.shafts.values()) if (s.kind === 'partyElevator' && s.cars.some((c) => c.riders.includes(p.id))) return true
  return false
}

export function personThought(g: Game, p: Person) {
  if (p.kind === 'vip') return p.mood > 30 ? 'Hmph. This service is dreadful.' : 'Rather splendid, I must say.'
  if (partyRider(g, p)) return PARTY_THOUGHTS[p.id % PARTY_THOUGHTS.length]
  if (p.mood > 70) return 'This elevator is SO slow! 😤'
  if (p.mood > 45) return 'Ugh, I\'ve been waiting forever…'
  if (p.mood > 25) return 'Come on, come on…'
  if (p.purpose === 'train') return ['Here it comes! 🚇', 'I hope I get a window seat.', 'Mind the gap!'][p.id % 3]
  const dest = g.facilities.get(p.goalFac) ?? g.facilities.get(p.at)
  const fun = dest && FUN_THOUGHTS[dest.kind]
  if (fun) return fun[p.id % fun.length]
  if (p.purpose === 'shop') return 'Yum, can\'t wait! 😋'
  if (p.purpose === 'exit') return 'What a day!'
  if (p.purpose === 'work') return 'Another day, another dollar.'
  if (p.purpose === 'fire') return 'Stand back, everyone!'
  return 'I love this tower! 😊'
}
