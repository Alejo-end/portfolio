import { C, CLOTH, HAIR, PANTS, SKIN } from './palette'
import type { Cue } from './sound'

// No ticket: get from Sörnäinen to Rautatientori by metro, tram, bus or
// bike without paying, at night, in rush hour, or the long way to Kamppi.
// Or the way home: back to Sörnäinen at three in the morning.
// Pure game state and rules. Drawing lives in art.ts, sound in sound.ts.

export type Mode = 'metro' | 'tram' | 'bus' | 'bike'
export type Transit = Exclude<Mode, 'bike'>
// A stop, its Swedish name, what the group chat calls it, and a line about
// the neighborhood for when you pull in.
export type Stop = { name: string; sv: string; nick: string; note: string }

type Line = {
    stops: Stop[]
    // What captions and the group chat call the vehicle and the place you wait.
    vehicle: string
    place: string
    // Minutes between stops, and until the next one comes.
    rideMin: number
    waitMin: number
    // Seconds of play per ride, by stop.
    segment: number[]
    // Chance per arrival, by stop: plain clothes in the car, vests in the
    // car, vests waiting to board. At the last stop, vests checking people
    // on their way out.
    plain: number[]
    vests: number[]
    waiting: number[]
    exit: number
}

const STREET: Stop[] = [
    { name: 'Sörnäinen', sv: 'Sörnäs', nick: 'sörkka', note: 'Kurvi, the bars still open.' },
    { name: 'Hakaniemi', sv: 'Hagnäs', nick: 'hakis', note: 'The red brick market hall on the square.' },
    { name: 'Kaisaniemi', sv: 'Kajsaniemi', nick: 'kaisaniemi', note: 'The botanic garden glasshouses behind the railings.' },
    { name: 'Rautatientori', sv: 'Järnvägstorget', nick: 'rautsikka', note: 'The stone men keep watch over the square.' },
]

export const LINES: Record<Transit, Line> = {
    metro: {
        stops: [
            STREET[0],
            STREET[1],
            {
                name: 'Helsingin yliopisto',
                sv: 'Helsingfors universitet',
                nick: 'yliopisto',
                note: 'Students with tote bags, the Kaisa library upstairs.',
            },
            STREET[3],
        ],
        vehicle: 'train',
        place: 'platform',
        rideMin: 2,
        waitMin: 3,
        segment: [16, 12, 10, 10],
        plain: [0.2, 0.2, 0.25, 0.25],
        vests: [0.15, 0.15, 0.2, 0.2],
        waiting: [0.15, 0.2, 0.2, 0.2],
        exit: 0.4,
    },
    // Plain clothes like trams. Slower than the metro, one wait still fits.
    tram: {
        stops: STREET,
        vehicle: 'tram',
        place: 'stop',
        rideMin: 2.5,
        waitMin: 4,
        segment: [14, 12, 12, 12],
        plain: [0.25, 0.25, 0.25, 0.25],
        vests: [0.15, 0.15, 0.15, 0.15],
        waiting: [0.15, 0.2, 0.2, 0.2],
        exit: 0.3,
    },
    // Few inspectors, but the driver watches the doors. Any wait makes you late.
    bus: {
        stops: STREET,
        vehicle: 'bus',
        place: 'stop',
        rideMin: 3,
        waitMin: 5,
        segment: [14, 12, 12, 12],
        plain: [0.05, 0.05, 0.05, 0.05],
        vests: [0.15, 0.15, 0.15, 0.15],
        waiting: [0.1, 0.15, 0.15, 0.15],
        exit: 0.2,
    },
}
// The long way carries on one stop to Kamppi.
const KAMPPI: Stop = { name: 'Kamppi', sv: 'Kampen', nick: 'kamppi', note: 'Narinkka square and the wooden chapel.' }
const LONG_STOPS: Record<Mode, Stop[]> = {
    metro: [...LINES.metro.stops, KAMPPI],
    tram: [...STREET, KAMPPI],
    bus: [...STREET, KAMPPI],
    bike: [...STREET, KAMPPI],
}
const SHORT_STOPS: Record<Mode, Stop[]> = { metro: LINES.metro.stops, tram: STREET, bus: STREET, bike: STREET }
// The way home runs the street backwards. Metro and tram are shut by then.
const HOME_STREET = [...STREET].reverse()
const HOME_STOPS: Record<Mode, Stop[]> = { metro: HOME_STREET, tram: HOME_STREET, bus: HOME_STREET, bike: HOME_STREET }
export const stopsOf = (g: Game) => (g.home ? HOME_STOPS : g.long ? LONG_STOPS : SHORT_STOPS)[g.mode]
export const lastStop = (g: Game) => stopsOf(g).length - 1

// The car is eleven slots long. Doors at 1, 5 and 9, seats elsewhere. On
// the bus, slot 0 is the driver's.
export const SLOTS = 11
export const DOORS = [1, 5, 9]
export const SEAT_FACE: Record<number, 1 | -1> = { 0: 1, 2: 1, 3: -1, 4: -1, 6: 1, 7: 1, 8: -1, 10: -1 }
export const PLAYER = -1
export const DRIVER = -2

// Clock in minutes after midnight. Each kind of run starts and meets at its own time.
const NIGHT = { start: 21 * 60 + 45, meet: 22 * 60 }
const LONG = { start: 21 * 60 + 40, meet: 22 * 60 }
const RUSH = { start: 8 * 60 + 40, meet: 9 * 60 }
// The easy run starts at nine: time for all of Kurvi first.
const EASY = { start: 21 * 60, meet: 22 * 60 }
// The way home: the phone dies at meet + GRACE, and the door code is in it.
const HOME = { start: 3 * 60 + 5, meet: 3 * 60 + 30 }
// Minutes on foot from each stop to the meeting point. Home runs the same
// street backwards, so the same table holds.
const WALK_MIN = [33, 21, 9, 0]
const WALK_LONG = [40, 28, 16, 8, 0]

// An AB single ticket in the app, at the 2025 price. Buying one takes a
// login and two minutes.
export const PRICE = 3.2
const BUYING = 2.6

// Side games while you wait on a platform or at a stop. Each costs time,
// and each can be played once per stop.
// Busking: notes fall in three lanes for BUSK seconds, FALL seconds from
// appearing to the line. Hits pay into the open case.
export const BUSK = 13
export const FALL = 1.6
const BUSK_MIN = 3
const GREAT = 0.3
const GOOD = 0.15
// The jammed ticket machine: three hits in the green, each faster and narrower.
const MACHINE_MIN = 1
const ZONES = [0.3, 0.22, 0.15]
const SPEEDS = [0.7, 1.0, 1.3]

// The bike: your own, locked outside the station since August. Seconds of
// riding per leg (Hämeentie, Pitkäsilta, Kaisaniemi, on to Kamppi), and
// minutes on the clock per second, ten to Rautatientori.
const BIKE_LEGS = [10, 9, 9, 9]
const BIKE_RATE = 10 / 28
// A rental scooter goes down the same lane half again as fast, and covers it
// in fewer minutes. Throttle pushes it harder for a moment, the park is a
// slow zone, and a flat battery leaves you kicking.
const SCOOTER = 0.6
const SCOOTER_SPEED = 1.5
const THROTTLE_SPEED = 2.1
const KICK_SPEED = 0.6
export const THROTTLE = 1.6
// Battery per second of lane, and what a throttle costs on top.
const DRAIN = 0.5
const THROTTLE_COST = 3
// The scooter's clock runs at a fixed rate per second, so going faster saves
// minutes and the slow zone costs them.
const scooterLeg = (len: number, leg: number) => (len * SCOOTER_SPEED) / (leg === 2 ? 1 : SCOOTER_SPEED)
export const bikeMinutes = (long: boolean, scooter = false) =>
    Math.round(
        1 +
            BIKE_RATE *
                (scooter ? SCOOTER : 1) *
                BIKE_LEGS.slice(0, long ? 4 : 3).reduce((a, len, leg) => a + (scooter ? scooterLeg(len, leg) : len), 0)
    )
// Pixels the lane moves past per second of riding.
export const LANE_SPEED = 60
export type Hazard = 'tracks' | 'scooter' | 'puddle' | 'walker' | 'gull' | 'door' | 'light'
export type Move = 'hop' | 'ring' | 'brake' | 'throttle'
const NEEDS: Record<Hazard, Move> = {
    tracks: 'hop',
    scooter: 'hop',
    puddle: 'hop',
    walker: 'ring',
    gull: 'ring',
    door: 'brake',
    light: 'brake',
}
/** The button that gets you past a hazard: hop, which on a scooter is a swerve, bell or brake. */
export const moveFor = (g: Game, kind: Hazard) =>
    NEEDS[kind] === 'hop' ? (g.scooter ? 'Swerve' : 'Hop') : NEEDS[kind] === 'ring' ? 'Bell' : 'Brake'
// How long before you reach something each move still works, in seconds.
const REACH: Record<Move, number> = { hop: 0.45, ring: 1.4, brake: 0.9, throttle: 0 }
// What turns up on each leg. Every leg ends at a traffic light.
const HAZARDS: Hazard[][] = [
    ['tracks', 'scooter', 'walker', 'puddle', 'door'],
    ['walker', 'gull', 'puddle', 'scooter'],
    ['door', 'walker', 'scooter', 'tracks'],
    ['walker', 'scooter', 'tracks', 'door', 'puddle'],
]
const BIKE_NOTES: Record<string, string> = {
    Hakaniemi: 'Hakaniemi. Over Pitkäsilta.',
    Kaisaniemi: 'Kaisaniemi. Along the park.',
    Rautatientori: 'Rautatientori. On past the station.',
}
const HOME_NOTES: Record<string, string> = {
    Kaisaniemi: 'Kaisaniemi. Onto Pitkäsilta.',
    Hakaniemi: 'Hakaniemi. Up Hämeentie, slowly.',
}
export const HOP = 0.5
// Seconds on the ground after a fall, and at a red light.
export const DOWN = 1.6
export const RED = 1.8
// Two red lights and the police at the station want a word.
const POLICE_REDS = 2
const POLICE_MIN = 6

// How long one line of chatter stays up, and the pause before the reply.
const SAY = 1.6
const REPLY = 0.25
export const PLATFORM_WAIT = 6
const CHOOSE = 3.4

// Door timeline, in seconds from the moment the vehicle appears.
export const ARRIVE = 2.6
export const OPEN = ARRIVE + 0.5
export const BOARD = OPEN + 1.4
export const BOARD_WALK = 0.6
const DWELL = 4.6
export const CHIME = 1.0
export const SHUT = 0.6
export const DEPART = 2.2
const JUMP = 0.4

const CHECK = 1.5
const STALL = 5
const STEP = 0.55
// Seconds after the doors shut before anyone starts checking.
const SETTLE = 1.2
// A key pressed for Hide just as an inspector reaches you must not show the ticket.
const LOCK = 0.4

export type Hair = 'short' | 'long' | 'bun' | 'bald' | 'curly'

export type Look = {
    skin: string
    hair: string
    coat: string
    pants: string
    hat: string | null
    bag: 'backpack' | 'shopping' | 'handbag' | null
    phone: boolean
    tag: string
    // What makes a crowd a crowd. All optional, so a plain look still draws.
    style?: Hair
    beard?: boolean
    glasses?: boolean
    scarf?: string | null
    headphones?: string | null
    dog?: string | null
    pram?: boolean
    guitar?: boolean
    asleep?: boolean
    // You, after Kurvi: a kebab in hand, red in the face.
    kebab?: boolean
    flushed?: boolean
    // Sets when this person blinks and nods, so a crowd does not do it in step.
    seed?: number
}

export type Rider = {
    id: number
    slot: number
    dx: number
    seated: boolean
    face: 1 | -1
    look: Look
    checked: boolean
    claimed: boolean
    slow: number
    okAt: number
}

export type Inspector = {
    id: number
    x: number
    dx: number
    dir: 1 | -1
    goal: number | null
    look: Look
    plain: boolean
    active: boolean
    aboard: boolean
    leaving: boolean
    door: number
    busy: number
    target: number | null
    passed: boolean
    cue: number
}

// Someone who only passes through a stop: boarding, or getting off and leaving.
export type Extra = { look: Look; door: number; dx: number; off: boolean; delay: number; vest?: boolean }

export type Phase =
    | 'splash'
    | 'title'
    | 'intro'
    | 'buy'
    | 'platform'
    | 'doors'
    | 'ride'
    | 'check'
    | 'ticket'
    | 'exit'
    | 'outro'
    | 'machine'
    | 'busk'
    | 'bike'
    | 'cut'
    | 'tourist'
    | 'kurvi'

export type Ending = 'made' | 'late' | 'fined' | 'fake'
export type Kind = 'night' | 'easy' | 'rush' | 'long' | 'daily' | 'home'

export type Note = { t: number; lane: number; hit: 'great' | 'ok' | 'miss' | null }
export type Busk = { notes: Note[]; earned: number; said: string; saidAt: number }
export type Jam = {
    stage: 'menu' | 'play' | 'done'
    // Every machine is broken its own way: the green slides, runs from the
    // light, or the light changes its mind. And what its screen says.
    quirk: 'steady' | 'drift' | 'shy' | 'jumpy'
    screen: string
    zoneDir: 1 | -1
    dodged: boolean
    round: number
    pos: number
    dir: 1 | -1
    zone: [number, number]
    speed: number
    result: 'win' | 'fail' | 'sulk' | 'paid' | 'left' | null
    hitAt: number
}

// Something in the bike lane, `d` seconds of riding from the start.
export type Obstacle = {
    kind: Hazard
    d: number
    red: boolean
    look: Look | null
    done: 'ok' | 'fail' | null
    at: number
}
export type Bike = {
    s: number
    // Where each leg ends.
    legs: number[]
    obstacles: Obstacle[]
    // Seconds left stopped: on the ground, at a red light, or braking.
    hold: number
    hopAt: number
    hopLen: number
    // The scooter's battery in percent, and when the throttle last went down.
    battery: number
    throttleAt: number
    ringAt: number
    brakeAt: number
    downAt: number
    reds: number
    stops: number
}

// Cutscenes are a few shots, each with its own caption. art.ts draws them.
export type ShotId =
    | 'rabbit'
    | 'chat'
    | 'wallet'
    | 'badge'
    | 'lock'
    | 'saddle'
    | 'police'
    | 'lamp'
    | 'arrive'
    | 'parked'
    | 'kurvi'
    | 'shh'
    | 'gone'
    | 'gossip'
    | 'bribe'
    | 'ramble'
    | 'gull'
    | 'scan'
    | 'door'
    | 'pass'
    | 'inked'
    | 'tip'
    | 'showink'
    | 'leave'
    | 'shift'
    | 'window'
    | 'other'
export type Shot = { id: ShotId; dur: number; caption: string; cue?: Cue }
export type Cut = { shots: Shot[]; n: number; then: (g: Game) => void }

export type ActionId =
    | 'start'
    | 'easy'
    | 'daily'
    | 'rush'
    | 'long'
    | 'home'
    | 'buy'
    | 'next'
    | 'metro'
    | 'tram'
    | 'bus'
    | 'bike'
    | 'jump'
    | 'front'
    | 'walk'
    | 'hide'
    | 'stall'
    | 'show'
    | 'giveup'
    | 'stepoff'
    | 'again'
    | 'board'
    | 'machine'
    | 'busk'
    | 'hit'
    | 'pay'
    | 'leave'
    | 'lane0'
    | 'lane1'
    | 'lane2'
    | 'hop'
    | 'ring'
    | 'brake'
    | 'throttle'
    | 'kebab'
    | 'bar'
    | 'bribe'
    | 'ramble'
    | 'sleep'
    | 'pickup'
    | 'pizza'
    | 'scooter'
    | 'talk'
    | 'left'
    | 'right'
    | 'pita0'
    | 'pita1'
    | 'pita2'
    | 'pull'
    | 'yes'
    | 'no'
    | 'pour0'
    | 'pour1'
    | 'pour2'
    | 'help'
    | 'ans0'
    | 'ans1'
    | 'ans2'
    | 'kiosk'
    | 'pesula'
    | 'phone'
    | 'panL'
    | 'panR'
    | 'wash0'
    | 'wash1'
    | 'wash2'
    | 'wash3'
    | 'wash4'
    | 'wash5'
    | 'kticket'
    | 'scratch'
    | 'sauna'
    | 'rabbit'
    | 'loyly'
    | 'sweat'
    | 'scr0'
    | 'scr1'
    | 'scr2'
    | 'scr3'
    | 'scr4'
    | 'scr5'
    | 'tattoo'
    | 'ink0'
    | 'ink1'
    | 'ink2'
    | 'breathe'
    | 'stay'
    | 'showink'
    | 'wave'
// `key` is a letter that does this action on a keyboard, in place of a
// number; `note` is a word or two shown beside the label, like its cost.
export type Action = { id: ActionId; label: string; disabled?: boolean; key?: string; note?: string }

export type Game = {
    phase: Phase
    // The row picked on the title menu.
    menu: number
    mode: Mode
    kind: Kind
    rush: boolean
    easy: boolean
    long: boolean
    home: boolean
    daily: string | null
    start: number
    meet: number
    ticket: boolean
    // Where the ticket came from: the app, coins at the machine, or a jammed machine.
    ticketFrom: 'app' | 'cash' | 'glitch' | null
    // Coins in your pocket, from busking.
    cash: number
    // Stops where you already busked or tried the machine.
    busked: number[]
    machines: number[]
    busk: Busk | null
    jam: Jam | null
    bike: Bike | null
    cut: Cut | null
    // The opening plays once per visit, not on every retry.
    opened: boolean
    // Through a puddle on the bike. It shows on your jeans.
    wet: boolean
    // Kurvi before you go: a kebab to go, free shots at the bar, or both.
    kebab: boolean
    drunk: boolean
    went: Place[]
    // Kurvi has two faces round a corner: CAM_MAX looks along Hämeentie, 0
    // round the corner along the side street. Which one, where you are
    // walking to, and when you set off round the corner (-1 when standing).
    cam: number
    camTo: number
    cornerAt: number
    // When you went for the rabbit on the pavement, which then left (-1 if not yet).
    rabbitAt: number
    // The ticket app in your hand, or in your pocket, and since when.
    phoneUp: boolean
    phoneAt: number
    // When you came out of the bar. The world leans for a few seconds after.
    drunkAt: number
    // A free scooter ride code, where it turns up this run, and riding the
    // scooter it unlocked.
    code: boolean
    codeAt: Place
    // The bar's shot of the night, and the game at the counter of a Kurvi place.
    drink: Drink
    kurvi: Kurvi | null
    // The tattoo you left Lin's with, for its close-up.
    lastInk: Ink | null
    // The Kurvi place you just left, as it stood, for the shot of what you came away with.
    left: Kurvi | null
    // The first stranger you had a real word with. They turn up again at the end.
    met: Look | null
    // Whoever got the fine you hid from, for the shot of it.
    other: Look | null
    // You have been on board at some point this run.
    everAboard: boolean
    // Clean slices off the spit: a better kebab is a better bribe.
    slices: number
    // What happened to the kebab, if it is gone: for what you say at the end.
    lostKebab: 'floor' | 'gull' | 'fall' | 'kept' | null
    // What you and Kaveri say at the end, picked once when the run ends.
    said: { you: string; kaveri: string; chat: string[] }
    scooter: boolean
    // In the car: who you already talked to, a coin on the floor, and who
    // you are walking over to talk to.
    talked: number[]
    coin: number | null
    goTalk: number | null
    // A slot or a rider picked by clicking the picture, for the next action.
    aim: number | null
    // What you were fined after trying instead of a ticket, for the group chat.
    caughtWith: 'kebab' | 'story' | 'ink' | null
    // The run's side errand, a different one every run.
    quest: Quest
    // Picked up the thing Kaveri lost.
    found: boolean
    // What the tourist was told: the right stop or not.
    helped: 'right' | 'wrong' | null
    paid: number
    flags: string[]
    t: number
    time: number
    clock: number
    at: number
    aboard: boolean
    riders: Rider[]
    crew: Inspector[]
    player: {
        slot: number
        x: number
        door: number
        queued: number | null
        hidden: boolean
        cleared: boolean
        asleep: boolean
        jump: number
        jumping: boolean
    }
    crowd: Extra[]
    look: Look
    heat: number
    stalled: boolean
    sweep: boolean
    segment: number
    rideFrom: number
    rideT: number
    closeAt: number
    chimed: boolean
    bounced: boolean
    // You let this one go from the platform, to wait for the next.
    waved: boolean
    spotted: boolean
    checker: number | null
    checkFrom: 'ride' | 'exit' | 'driver'
    verdict: 'pass' | 'fail' | null
    ending: Ending | null
    note: string
    caption: string
    tip: string
    // When the last tip arrived, for the phone notification on screen.
    tipAt: number
    bubble: { id: number; text: string; until: number } | null
    // Chatter between riders: the lines still to say, and when the next one
    // is due. -1 means this stretch of the ride has not rolled for it yet.
    chat: { id: number; text: string }[]
    chatAt: number
    cues: Cue[]
    rand: () => number
    ids: number
}

// Things Kaveri loses. One of them turns up at a stop, hung where its owner might see it.
export const LOST = [
    { id: 'mitten', name: 'red mitten', story: 'Kaveri lost it on Friday.', short: 'mitten' },
    { id: 'beanie', name: 'yellow beanie', story: 'Gone since the sauna on Sunday.', short: 'beanie' },
    { id: 'keys', name: 'keys, rubber duck keyring', story: 'Kaveri has been sleeping on a sofa since Tuesday.', short: 'keys' },
    { id: 'scarf', name: 'striped scarf', story: 'Their grandmother knitted it.', short: 'scarf' },
    { id: 'umbrella', name: 'green umbrella', story: 'Left on a bench in October.', short: 'umbrella' },
] as const
export type Lost = (typeof LOST)[number]['id']

// Places a tourist might ask for, and the metro stop that is right for each.
const PLACES = [
    { name: 'Ateneum', stop: 'Rautatientori' },
    { name: 'the Kaisa library', stop: 'Helsingin yliopisto' },
    { name: 'Senate Square', stop: 'Helsingin yliopisto' },
    { name: 'the market hall', stop: 'Hakaniemi' },
    { name: 'Tennispalatsi', stop: 'Kamppi' },
    { name: 'the Chapel of Silence', stop: 'Kamppi' },
] as const
const ANSWERS = ['Hakaniemi', 'Helsingin yliopisto', 'Rautatientori', 'Kamppi']

export type Quest =
    | { kind: 'lost'; item: Lost; at: number }
    | { kind: 'tourist'; place: string; right: string; options: string[]; at: number }

// One errand per run, at a random stop before the last.
function rollQuest(g: Game): Quest {
    const at = Math.floor(g.rand() * lastStop(g))
    if (g.rand() < 0.5) return { kind: 'lost', item: pick(g, LOST).id, at }
    const place = pick(g, PLACES)
    const wrong = ANSWERS.filter((a) => a !== place.stop)
    const options = [place.stop, ...wrong.sort(() => g.rand() - 0.5).slice(0, 2)].sort(() => g.rand() - 0.5)
    return { kind: 'tourist', place: place.name, right: place.stop, options, at }
}

export const lostOf = (g: Game) => (g.quest.kind === 'lost' ? LOST.find((l) => l.id === (g.quest as { item: Lost }).item)! : null)
/** The errand waiting at this stop, if it is still there. */
export const questHere = (g: Game) =>
    g.mode !== 'bike' &&
    g.quest.at === g.at &&
    (g.quest.kind === 'lost' ? !g.found : g.helped === null)

export type Ui = {
    phase: Phase
    caption: string
    tip: string
    clock: string
    where: string
    heat: number
    countdown: string
    // Someone checking is two seats or less from you.
    close: boolean
    share: string
    cash: string
    actions: Action[]
}

function mulberry32(seed: number) {
    let a = seed >>> 0
    return () => {
        a = (a + 0x6d2b79f5) >>> 0
        let t = a
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

const pick = <T>(g: Game, list: readonly T[]): T => list[Math.floor(g.rand() * list.length)]
/** One way of saying it, picked fresh each time. Flavor only, so the daily seed is left alone. */
export const say = (lines: readonly string[]) => lines[Math.floor(Math.random() * lines.length)]
/** The vehicle a run takes. Only transit scenes ask: a bike run never waits for one. */
export const transitOf = (g: Game) => g.mode as Transit
const line = (g: Game) => LINES[transitOf(g)]

export const clockText = (minutes: number) => {
    const m = Math.floor(minutes)
    return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`
}

export const euro = (n: number) => `${n.toFixed(2).replace('.', ',')} €`

// Rush hour fills the cars, and the inspectors come out for it. The easy
// run has half as many.
const busy = (g: Game) => (g.rush ? 1.4 : g.easy ? 0.5 : 1)
// The easy run's inspectors walk and check a third slower.
const pace = (g: Game) => (g.easy ? 1.3 : 1)
// The easy run's odds of getting past someone, added on top.
const luck = (g: Game) => (g.easy ? 0.15 : 0)
const odds = (g: Game, kind: 'plain' | 'vests', st: number) => Math.min(0.6, line(g)[kind][st] * busy(g))
const waitingOdds = (g: Game, st: number) =>
    Math.min(0.7, (st === lastStop(g) ? line(g).exit : line(g).waiting[st]) * busy(g))

const STYLES: Hair[] = ['short', 'short', 'long', 'long', 'bun', 'bald', 'curly']
const DOGS = ['#c8a46a', '#3a2a20', '#e8e4dc', '#8a6a4a', '#1f1f1f']
const PHONES = ['#e8e4dc', '#1a1a1a', '#d84a3a']

function makeLook(g: Game): Look {
    const coat = pick(g, CLOTH)
    const hat = g.rand() < 0.35 ? pick(g, CLOTH) : null
    const r = g.rand()
    return {
        skin: pick(g, SKIN),
        hair: pick(g, HAIR),
        coat: coat.color,
        pants: pick(g, PANTS),
        hat: hat?.color ?? null,
        bag: r < 0.15 ? 'backpack' : r < 0.22 ? 'shopping' : r < 0.32 ? 'handbag' : null,
        phone: g.rand() < 0.6,
        tag: hat ? `${hat.name} beanie` : `${coat.name} coat`,
        style: pick(g, STYLES),
        beard: g.rand() < 0.18,
        glasses: g.rand() < 0.2,
        scarf: g.rand() < 0.3 ? pick(g, CLOTH).color : null,
        headphones: g.rand() < 0.15 ? pick(g, PHONES) : null,
        dog: g.rand() < 0.07 ? pick(g, DOGS) : null,
        guitar: g.rand() < 0.05,
        seed: g.rand(),
    }
}

const vestLook = (g: Game): Look => ({
    skin: pick(g, SKIN),
    hair: pick(g, HAIR),
    coat: C.navy,
    pants: C.navyD,
    hat: null,
    bag: null,
    phone: false,
    tag: 'vest',
    style: pick(g, STYLES),
    beard: g.rand() < 0.25,
    glasses: g.rand() < 0.3,
    seed: g.rand(),
})

function rider(g: Game, slot: number, seated: boolean, face: 1 | -1, dx = 0): Rider {
    const look = makeLook(g)
    // Some of those sitting are asleep, and nobody has a dog on a seat.
    if (seated) Object.assign(look, { dog: null }, g.rand() < 0.1 && { asleep: true, phone: false })
    else if (g.rand() < 0.12) look.pram = true
    return { id: g.ids++, slot, dx, seated, face, look, checked: false, claimed: false, slow: 0, okAt: -9 }
}

function inspector(g: Game, door: number, dx: number, plain: boolean, aboard: boolean): Inspector {
    const look = plain ? { ...makeLook(g), phone: false, bag: null, dog: null, guitar: false } : vestLook(g)
    return {
        id: g.ids++,
        x: door,
        dx,
        dir: dx < 0 ? -1 : 1,
        goal: null,
        look,
        plain,
        active: false,
        aboard,
        leaving: false,
        door,
        busy: 0,
        target: null,
        passed: false,
        cue: 0,
    }
}

// A fresh car for the next arrival, with whoever is waiting inside it.
function fillCar(g: Game) {
    const st = g.at
    const plain = g.rand() < odds(g, 'plain', st)
    const vests = !plain && g.rand() < odds(g, 'vests', st)
    const full = g.rush ? 0.3 : 0
    const riders: Rider[] = []
    for (const [slot, face] of Object.entries(SEAT_FACE)) {
        if (g.mode === 'bus' && slot === '0') continue
        if (g.rand() < 0.62 + full) riders.push(rider(g, Number(slot), true, face))
    }
    for (const door of [1, 9]) {
        if (g.rand() < 0.5 + full) riders.push(rider(g, door, false, g.rand() < 0.5 ? 1 : -1, g.rand() < 0.5 ? -3 : 3))
    }
    if (g.rand() < 0.4 + full) riders.push(rider(g, 5, false, -1, 6))

    const crew: Inspector[] = []
    if (plain || vests) {
        const door = pick(g, [1, 9])
        crew.push(inspector(g, door, -4, plain, true), inspector(g, door, 4, plain, true))
        const kept = riders.filter((r) => r.seated || r.slot !== door)
        // The chat describes plain clothes by what they wear, so nobody
        // else in the car may wear the same thing.
        if (plain) {
            for (const r of kept) while (r.look.tag === crew[0].look.tag) r.look = makeLook(g)
        }
        riders.length = 0
        riders.push(...kept)
    }
    g.riders = riders
    g.crew = crew
}

function addPlatformCrew(g: Game) {
    const door = pick(g, DOORS)
    g.crew.push(inspector(g, door, -7, false, false), inspector(g, door, 7, false, false))
}

const waiting = (g: Game) => g.crew.filter((i) => !i.aboard)

// One place noticing where you have been: each kind counts once a run.
function combo(g: Game, id: string) {
    const flag = `combo:${id}`
    if (!g.flags.includes(flag)) g.flags.push(flag)
}
/** How many times tonight one place noticed another. */
export const combos = (g: Game) => g.flags.filter((f) => f.startsWith('combo:')).length

// On the easy run, or once Lin has tattooed you, the chat is always right.
const sure = (g: Game) => g.easy || g.flags.includes('inked') || g.flags.includes('dog')

function trainTip(g: Game) {
    const { vehicle, place } = line(g)
    const nick = stopsOf(g)[g.at].nick
    const on = g.mode === 'metro' ? 'the westbound' : `the ${vehicle}`
    const plain = g.crew.find((i) => i.plain)
    const vests = waiting(g).length
    // On the easy run the chat is always right.
    const r = sure(g) ? (plain || vests ? 0 : 0.5) : g.rand()
    if (plain && r < 0.75) return `plainclothes on ${on}, ${plain.look.tag}`
    if (vests && r < 0.75) return `${vests} vests on ${nick} ${place}`
    if (r < 0.15) return `plainclothes on ${on}, ${pick(g, CLOTH).name} beanie`
    if (r < 0.65) return `${nick} clear`
    return g.mode === 'metro' ? 'vests at kalasatama, eastbound' : 'vests at kallio, other way'
}

function stationTip(g: Game, next: number) {
    const nick = stopsOf(g)[next].nick
    const place = line(g).place
    const ahead = waiting(g).length
    const r = sure(g) ? (ahead ? 0 : 0.5) : g.rand()
    if (ahead && r < 0.75) return `${ahead} vests on ${nick} ${place}`
    if (!ahead && r < 0.25) return `vests on ${nick} ${place}?`
    return `${nick} clear`
}

const freshPlayer = (slot = 5) => ({
    slot,
    x: slot,
    door: 5,
    queued: null,
    hidden: false,
    cleared: false,
    asleep: false,
    jump: 0,
    jumping: false,
})

// Passengers at the doors. They keep clear of the vests (±7) and of you, left of door 5.
function makeCrowd(g: Game, on: number, off: number) {
    g.crowd = []
    for (let n = 0; n < on + off; n++) {
        const door = pick(g, DOORS)
        const look = makeLook(g)
        if (g.rand() < 0.12) look.pram = true
        g.crowd.push({
            look,
            door,
            dx: door === 5 ? 16 : pick(g, [-16, 16]),
            off: n >= on,
            delay: g.rand() * 0.8,
        })
    }
}

export function createGame(seed = Date.now()): Game {
    return {
        phase: 'title',
        menu: 0,
        mode: 'metro',
        kind: 'night',
        rush: false,
        easy: false,
        long: false,
        home: false,
        daily: null,
        start: NIGHT.start,
        meet: NIGHT.meet,
        ticket: false,
        ticketFrom: null,
        cash: 0,
        busked: [],
        machines: [],
        busk: null,
        jam: null,
        bike: null,
        cut: null,
        opened: false,
        wet: false,
        kebab: false,
        drunk: false,
        drunkAt: -99,
        went: [],
        cam: CAM_MAX,
        camTo: CAM_MAX,
        cornerAt: -1,
        rabbitAt: -1,
        phoneUp: true,
        phoneAt: -99,
        code: false,
        codeAt: 'pizza',
        drink: DRINKS[0],
        kurvi: null,
        lastInk: null,
        left: null,
        met: null,
        other: null,
        everAboard: false,
        slices: 1,
        lostKebab: null,
        said: { you: '', kaveri: '', chat: [] },
        scooter: false,
        talked: [],
        coin: null,
        goTalk: null,
        caughtWith: null,
        quest: { kind: 'lost', item: 'mitten', at: 0 },
        aim: null,
        found: false,
        helped: null,
        paid: 0,
        flags: [],
        t: 0,
        time: 0,
        clock: NIGHT.start,
        at: 0,
        aboard: false,
        riders: [],
        crew: [],
        crowd: [],
        player: freshPlayer(),
        look: {
            skin: SKIN[1],
            hair: HAIR[0],
            coat: '#2c2c30',
            pants: '#3b5a86',
            hat: '#2c2c30',
            bag: null,
            phone: false,
            tag: 'you',
            seed: 0.3,
        },
        heat: 0,
        stalled: false,
        sweep: false,
        segment: 0,
        rideFrom: NIGHT.start,
        rideT: 0,
        closeAt: 0,
        chimed: false,
        bounced: false,
        waved: false,
        spotted: false,
        checker: null,
        checkFrom: 'ride',
        verdict: null,
        ending: null,
        note: '',
        caption: TITLE_CAPTION,
        tip: '',
        tipAt: -9,
        bubble: null,
        chat: [],
        chatAt: -1,
        cues: [],
        rand: mulberry32(seed),
        ids: 0,
    }
}

const TITLE_CAPTION = 'Get to Rautatientori by 22:00. You have no ticket.'
// The kinds of run, in the order of the rows on the departure board.
const KINDS: Kind[] = ['night', 'easy', 'daily', 'rush', 'long', 'home']

/** How long the disclaimer stays up, the first time anyone opens the game. */
export const SPLASH = 4.2

export function splash(g: Game) {
    enter(g, 'splash', 'This is fiction. The author pays for a ticket: continuous season ticket, billed monthly.')
}

function enter(g: Game, phase: Phase, caption?: string) {
    g.phase = phase
    g.t = 0
    if (caption !== undefined) g.caption = caption
}

function begin(g: Game, kind: Kind) {
    let variant: Kind = kind
    g.kind = kind
    g.daily = null
    if (kind === 'daily') {
        // Everyone gets the same run today, and its kind is part of the draw.
        const d = new Date()
        g.daily = `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`
        g.rand = mulberry32(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate())
        variant = pick(g, ['night', 'rush', 'long'] as const)
    }
    const times = { night: NIGHT, rush: RUSH, long: LONG, easy: EASY, home: HOME, daily: NIGHT }[variant]
    Object.assign(g, {
        rush: variant === 'rush',
        easy: variant === 'easy',
        long: variant === 'long',
        home: variant === 'home',
        start: times.start,
        meet: times.meet,
        ticket: false,
        ticketFrom: null,
        cash: 0,
        busked: [],
        machines: [],
        busk: null,
        jam: null,
        bike: null,
        cut: null,
        wet: false,
        kebab: false,
        drunk: false,
        drunkAt: -99,
        went: [],
        cam: CAM_MAX,
        camTo: CAM_MAX,
        cornerAt: -1,
        rabbitAt: -1,
        phoneUp: true,
        phoneAt: -99,
        code: false,
        codeAt: 'pizza',
        drink: DRINKS[0],
        kurvi: null,
        lastInk: null,
        left: null,
        met: null,
        other: null,
        everAboard: false,
        slices: 1,
        lostKebab: null,
        said: { you: '', kaveri: '', chat: [] },
        scooter: false,
        talked: [],
        coin: null,
        goTalk: null,
        caughtWith: null,
        found: false,
        helped: null,
        paid: 0,
        flags: [],
        clock: times.start,
        at: 0,
        aboard: false,
        riders: [],
        crew: [],
        crowd: [],
        heat: 0,
        ending: null,
        verdict: null,
        note: '',
        tip: '',
        bubble: null,
        chat: [],
        chatAt: -1,
    })
    g.quest = rollQuest(g)
    g.codeAt = pick(g, ['kebab', 'pizza', 'bar'] as const)
    if (g.home) {
        // Six hours of Kurvi already behind you, and it shows.
        g.drunk = true
        g.drunkAt = g.time
        g.drink = pick(g, DRINKS)
        const home = (g: Game) =>
            enter(
                g,
                'intro',
                `Rautatientori, ${clockText(g.start)}. Kaveri took a taxi. Phone at 4%, dead by ${clockText(g.meet + GRACE)}. The door code is in it.`
            )
        if (g.opened) return home(g)
        g.opened = true
        return cut(g, [{ id: 'chat', dur: 3, caption: 'A message from Kaveri.', cue: 'buzz' }], home)
    }
    const to = g.long ? 'Kamppi' : 'Rautatientori'
    const lead = g.easy ? 'Easy run. ' : ''
    const intro = (g: Game) =>
        enter(g, 'intro', `${lead}Kurvi, Hämeentie, ${clockText(g.start)}. Meeting at ${to} at ${clockText(g.meet)}.`)
    if (g.opened) return intro(g)
    g.opened = true
    cut(
        g,
        [
            { id: 'chat', dur: 3, caption: 'A message from Kaveri.', cue: 'buzz' },
            { id: 'wallet', dur: 2.6, caption: 'Your wallet.' },
        ],
        intro
    )
}

// ——— Kurvi, before you go ————————————————————————————————————————————
// The kebab place, the pizzeria and the bar each cost minutes and each have a
// small game at the counter. One of them has a free scooter code this run.
// The laundromat has coins left in its machines, the kiosk sells tickets
// and scratch cards, card accepted, and the public sauna is a contest of
// who can take the most löyly. Upstairs over the tram stop, Lin tattoos
// walk-ins from her flash sheets, if they can hold still.

export type Place = 'kebab' | 'pizza' | 'bar' | 'kiosk' | 'pesula' | 'sauna' | 'tattoo'

// The tattoo: Lin's flash sheet on the wall, each design a few strokes of
// the needle, in canvas pixels on your forearm.
export const FLASH = [
    { name: 'Gull', strokes: [[128, 92, 139, 85], [139, 85, 149, 92], [151, 92, 161, 85], [161, 85, 172, 92], [145, 96, 155, 96]] },
    { name: 'Metro M', strokes: [[136, 99, 136, 84], [136, 84, 150, 94], [150, 94, 164, 84], [164, 84, 164, 99]] },
    { name: 'Peony', strokes: [[140, 91, 150, 83], [150, 83, 160, 91], [160, 91, 156, 99], [156, 99, 144, 99], [144, 99, 140, 91], [150, 99, 138, 103]] },
] as const
// Seconds the needle is down for each stroke, and lifted between two. Lin
// lines up for a moment first.
export const STROKE = 1.2
export const LIFT = 0.8
export const LINE_UP = 1.4
// The sting builds while the needle is down. Breathe while it is lifted.
const STING = 0.46
const BREATH = 0.6
// One stroke: is the needle down, which stroke, and how far along it.
export const needle = (t: number) => {
    const i = Math.floor(t / (STROKE + LIFT))
    const within = t - i * (STROKE + LIFT)
    return { i, down: t >= 0 && within < STROKE, along: Math.min(1, within / STROKE) }
}
// The ink: which design, the clock since the needle started (negative while
// she lines up), the sting so far, a breath taken this lift, and how each
// stroke came out.
export type Ink = { design: number; t: number; sting: number; breathed: boolean; marks: ('clean' | 'smudge' | null)[] }

// The sauna: how hot the room is (1 is a proper löyly), how ready the stones
// are for the next ladle, how much you can still take, and how long the room
// has held hot.
export type Steam = { heat: number; stones: number; sisu: number; hold: number }
/** Seconds the room has to stay at full heat for the regulars to approve. */
export const HOLD = 2.5
/** Hotter than this and you are out of the door. */
export const SCALD = 1.3

/** Which face of the Kurvi corner you look at: CAM_MAX on Hämeentie, 0 round the corner. */
export const CAM_MAX = 144
/** Seconds to walk off one street at the corner, and onto the other. */
export const CORNER_OUT = 0.9
export const CORNER_IN = 0.7

// What a laundromat drum can hold, and the symbols on a scratch card.
export type Wash = { kind: 'coin' | 'sock' | 'cat' | 'empty'; euros: number; open: boolean }
export const SYMBOLS = ['ticket', 'gull', 'kebab', 'sauna'] as const
export type Sym = (typeof SYMBOLS)[number]
export const SCRATCH = 2
const WASH_TRIES = 3

// Shots a Kurvi bar pours, each with the color it is in the glass.
export const DRINKS = [
    { name: 'Kossu', color: '#e8ecef' },
    { name: 'Salmari', color: '#1c1c1c' },
    { name: 'Fisu', color: '#cdbf8a' },
    { name: 'Jallu', color: '#a0602a' },
    { name: 'Lonkero', color: '#e8e070' },
    { name: 'Minttu', color: '#7ad0a0' },
    { name: 'Gambina', color: '#c03040' },
] as const
export type Drink = (typeof DRINKS)[number]

// Pizzas the cook might ask you to top, and what goes on each.
const PIZZAS = [
    { name: 'Opera', want: ['Ham', 'Tuna'] },
    { name: 'Berlusconi', want: ['Reindeer', 'Chanterelle'] },
    { name: 'Kebab', want: ['Kebab', 'Garlic'] },
    { name: 'Hawaii', want: ['Ham', 'Pineapple'] },
    { name: 'Kalle', want: ['Salami', 'Pickle'] },
] as const
export const TOPPINGS: Record<string, string> = {
    Ham: '#e89a9a',
    Tuna: '#c9b8a0',
    Reindeer: '#7a3a2a',
    Chanterelle: '#e8a83a',
    Kebab: '#9a5a32',
    Garlic: '#f2f0e0',
    Pineapple: '#f2d25e',
    Salami: '#b8402f',
    Pickle: '#5a8a3a',
    Banana: '#f2e08a',
    Salmiakki: '#1a1a1a',
    Herring: '#9aa3a8',
}

export type Drop = { lane: number; at: number; kind: 'meat' | 'chili' | 'onion'; done: boolean }

export type Kurvi = {
    place: Place
    // The bar shows its round first; the pizza goes in the oven last; the
    // kiosk asks what you want first.
    stage: 'show' | 'play' | 'oven' | 'menu' | 'done'
    // Pesula: six drums, and what is in each.
    washes: Wash[]
    // Kiosk: a scratch card, six cells, and which are scratched.
    cells: { sym: Sym; shown: boolean }[]
    steam: Steam
    ink: Ink
    // Kebab: the cook shaves the spit, slices fall in three lanes, and you
    // hold the pita under them.
    drops: Drop[]
    lane: number
    // Pizza: the order, the toppings offered one at a time, when the current
    // one came up, and how done the pizza is in the oven, 0 raw to 1 burnt.
    order: string
    want: string[]
    toppings: string[]
    shownAt: number
    bake: number
    // Bar: the three drinks on the counter and the round called out, by index.
    drinks: Drink[]
    round: number[]
    // How far along: toppings seen or drinks poured.
    n: number
    score: number
    // When the last input landed, and whether it was right, for the picture.
    at: number
    good: boolean
    doneAt: number
}

export const KURVI_MIN: Record<Place, number> = { kebab: 4, pizza: 3, bar: 5, kiosk: 2, pesula: 3, sauna: 6, tattoo: 5 }
export const POUR_SHOW = 0.9
// Seconds a slice takes from the spit to the pita, and the lanes' x on screen.
export const DROP_FALL = 1.1
export const LANE_X = [92, 128, 164]
// Seconds to decide on a topping, and to bake: golden in between.
const TOPPING_TIME = 1.8
/** Seconds to decide on a topping. Fewer with two shots in you. */
export const toppingTime = (g: Game) => TOPPING_TIME * (g.drunk ? 0.8 : 1)
const BAKE_TIME = 3.2
export const GOLDEN: [number, number] = [0.55, 0.78]

const shuffle = <T>(g: Game, list: T[]) => list.sort(() => g.rand() - 0.5)

function visit(g: Game, place: Place) {
    g.went.push(place)
    g.clock += KURVI_MIN[place]
    const k: Kurvi = {
        place, stage: 'play', washes: [], cells: [], steam: { heat: 0.35, stones: 1, sisu: 1, hold: 0 }, ink: { design: 0, t: -LINE_UP, sting: 0.2, breathed: false, marks: [] }, drops: [], lane: 1, order: '', want: [], toppings: [], shownAt: g.time, bake: 0,
        drinks: [], round: [], n: 0, score: 0, at: -9, good: false, doneAt: 0,
    }
    g.kurvi = k
    if (place === 'pesula') {
        // Half the drums have a coin someone forgot; the rest, whatever.
        const kinds = shuffle(g, ['coin', 'coin', 'coin', 'sock', 'cat', 'empty'] as Wash['kind'][])
        k.washes = kinds.map((kind) => ({ kind, euros: kind === 'coin' ? pick(g, [0.5, 1, 1, 2]) : 0, open: false }))
        return enter(g, 'kurvi', say(['Pesula. Warm, humming, empty. People forget coins in the drums. Three looks.', 'The laundromat. Nobody here but the dryers. Check three drums for coins.']))
    }
    if (place === 'sauna') {
        // A sauna voucher off a scratch card buys the good spot by the door.
        if (g.flags.includes('voucher')) {
            combo(g, 'voucher')
            return enter(g, 'kurvi', 'The voucher from the kiosk gets you a birch whisk and the spot by the door, where the air is. "Löyly?" Heat it and stay.')
        }
        // Fresh ink and steam do not get on.
        if (g.lastInk) {
            combo(g, 'inksauna')
            return enter(g, 'kurvi', 'The regulars look at the cling film on your arm and wince. "Fresh? That will sting in here." Heat it and stay, if you can.')
        }
        return enter(g, 'kurvi', say([
            'The public sauna. Two regulars on the top bench. "Löyly?" Heat it until it bites, and stay.',
            'Sauna. The regulars look at the ladle, then at you. Make it hot. Do not leave first.',
        ]))
    }
    if (place === 'tattoo') {
        k.stage = 'menu'
        // Lin can tell where you have been.
        if (g.drunk) {
            combo(g, 'drunkink')
            return enter(g, 'kurvi', `Lin smells the ${g.drink.name} before you sit down. "Pick one. And breathe slower than you think you need to." It will sting more.`)
        }
        if (g.flags.includes('sauna')) {
            combo(g, 'cleanink')
            k.ink.sting = 0
            return enter(g, 'kurvi', 'Lin looks at your arm. "Sauna? Good. Clean skin, slow pulse." Pick from the wall. It will sting less.')
        }
        return enter(g, 'kurvi', say([
            'Upstairs, the studio. Lin looks up from her drawing table. "Walk-in? Pick from the wall. Hold still and it is free."',
            'Lin\'s studio, over the tram stop. Twelve years in Kallio, flash sheets to the ceiling. "Choose one. Then breathe when I lift."',
        ]))
    }
    if (place === 'kiosk') {
        k.stage = 'menu'
        return enter(g, 'kurvi', say(['Kioski. Tickets behind the counter, card accepted. Scratch cards by the till.', 'The kiosk. The clerk looks up from a crossword. "Yes?"']))
    }
    if (place === 'kebab') {
        // Seven slices of meat, one chili, one onion, faster as it goes.
        const kinds = shuffle(g, ['meat', 'meat', 'meat', 'meat', 'meat', 'meat', 'meat', 'chili', 'onion'] as Drop['kind'][])
        let at = 0.8
        k.drops = kinds.map((kind, i) => {
            at += 0.75 - i * 0.03 + g.rand() * 0.25
            return { lane: Math.floor(g.rand() * 3), at, kind, done: false }
        })
        return enter(g, 'kurvi', say(['The kebab place. The cook shaves the spit. "Catch!"', 'The cook is in a hurry. "Hold the pita under it!"']))
    }
    if (place === 'pizza') {
        // Walk in with a kebab and that is the order: you brought half of it.
        const pizza = (g.kebab && PIZZAS.find((p) => p.name === 'Kebab')) || pick(g, PIZZAS)
        k.order = pizza.name
        k.want = [...pizza.want]
        const others = shuffle(g, Object.keys(TOPPINGS).filter((t) => !k.want.includes(t))).slice(0, 3)
        k.toppings = shuffle(g, [...k.want, ...others])
        if (g.kebab) {
            combo(g, 'kebabpizza')
            return enter(g, 'kurvi', 'The cook points at your kebab. "Kebab pizza. You brought half of it. Kebab and garlic, nothing else!" Then out of the oven when it is golden.')
        }
        if (g.drunk) {
            combo(g, 'fastpizza')
            return enter(g, 'kurvi', `Two ${g.drink.name}s in, the toppings come at you fast. "One ${pizza.name}. Quick!" Then out of the oven when it is golden.`)
        }
        return enter(g, 'kurvi', `The pizzeria is short a cook. "One ${pizza.name}. Quick!" Then out of the oven when it is golden.`)
    }
    g.drink = pick(g, DRINKS)
    k.stage = 'show'
    k.drinks = shuffle(g, [...DRINKS]).slice(0, 3)
    k.round = [0, 1, 2, 3].map(() => Math.floor(g.rand() * 3))
    enter(g, 'kurvi', say([`Billy K. Someone's birthday. "Your round! Remember the order."`, `Billy K. A birthday table waves you over. "You order for us!"`]))
}

// A scratch card: now and then three of one symbol, never more than two otherwise.
function scratchCard(g: Game) {
    const win = g.rand() < 0.4 ? pick(g, SYMBOLS) : null
    const rest = shuffle(g, SYMBOLS.filter((s) => s !== win).flatMap((s) => [s, s]))
    const syms = win ? [win, win, win, ...rest.slice(0, 3)] : rest.slice(0, 6)
    return shuffle(g, syms).map((sym) => ({ sym, shown: false }))
}

/** Three of a kind on the scratch card, once they are all showing. */
export const scratchWin = (k: Kurvi) => SYMBOLS.find((s) => k.cells.filter((c) => c.shown && c.sym === s).length >= 3) ?? null

function kioskInput(g: Game, k: Kurvi, id: ActionId) {
    k.at = g.time
    if (id === 'leave') {
        k.stage = 'done'
        k.doneAt = g.time - 1
        return
    }
    if (id === 'kticket') {
        g.ticket = true
        g.ticketFrom = 'cash'
        g.paid += PRICE
        g.cues.push('ok')
        k.score = -1
        k.stage = 'done'
        k.doneAt = g.time
        g.caption = `A paper ticket, ${euro(PRICE)} on the card. The clerk does not look up.`
        return
    }
    if (id === 'scratch') {
        k.cells = scratchCard(g)
        k.stage = 'play'
        // Coins from the dryers spend like any others, only slower.
        if (g.cash >= SCRATCH) {
            g.cash -= SCRATCH
            combo(g, 'coins')
            g.cues.push('coin')
            g.caption = `A scratch card, ${euro(SCRATCH)} in warm coins. The clerk counts them twice. Three of a kind wins.`
            return
        }
        g.paid += SCRATCH
        g.caption = `A scratch card, ${euro(SCRATCH)}. Three of a kind wins.`
        return
    }
    const cell = k.cells[Number(id[3])]
    if (!cell || cell.shown) return
    cell.shown = true
    g.cues.push('click')
    if (k.cells.every((c) => c.shown)) {
        k.stage = 'done'
        k.doneAt = g.time
        g.cues.push(scratchWin(k) ? 'ok' : 'fail')
    }
}

function washInput(g: Game, k: Kurvi, id: ActionId) {
    const w = k.washes[Number(id[4])]
    if (!w || w.open) return
    w.open = true
    k.n += 1
    k.at = g.time
    k.good = w.kind === 'coin'
    if (k.good) k.score += w.euros
    g.cues.push(k.good ? 'coin' : 'thud')
    g.caption = {
        coin: `${euro(w.euros)}. Still warm.`,
        sock: say(['One sock. Never the pair.', 'A sock. Damp.']),
        cat: say(['A cat. Asleep in the warm drum. You close it gently.', 'A cat looks at you. You close the door.']),
        empty: say(['Nothing. Lint.', 'Empty.']),
    }[w.kind]
    if (k.n < WASH_TRIES) return
    k.stage = 'done'
    k.doneAt = g.time
}

// A ladle on the stones. Hot stones give a proper löyly; cold ones only hiss.
function loyly(g: Game, k: Kurvi) {
    const s = k.steam
    k.at = g.time
    k.good = s.stones > 0.6
    s.heat += k.good ? 0.3 * s.stones : 0.05
    s.stones = Math.max(0, s.stones - (k.good ? 0.7 : 0.25))
    g.cues.push('hiss')
    g.caption = k.good
        ? say(['Tsshhh. The heat hits your back.', 'A wave of steam. Your ears burn.', 'Sssshh. One of the regulars sighs, happy.'])
        : say(['Tss. The stones are tired. Wait for them.', 'A weak hiss. Too soon.'])
    if (s.heat > SCALD) endSauna(g, k, false, say(['Too much. You are out of the door first.', 'Way too hot. You flee. The regulars do not move.']))
}

function endSauna(g: Game, k: Kurvi, won: boolean, caption: string) {
    k.good = won
    k.score = won ? 1 : 0
    k.stage = 'done'
    k.doneAt = g.time
    g.cues.push(won ? 'ok' : 'fail')
    g.caption = caption
}

// The room cools, the stones heat back up, and the heat wears you down.
function sweatOut(g: Game, k: Kurvi, dt: number) {
    const s = k.steam
    s.heat = Math.max(0, s.heat - 0.04 * dt)
    s.stones = Math.min(1, s.stones + 0.32 * dt)
    const sting = g.flags.includes('voucher') ? 0.75 : g.lastInk ? 1.35 : 1
    s.sisu -= (0.015 + s.heat * s.heat * 0.11) * sting * dt
    s.hold = s.heat >= 1 ? s.hold + dt : 0
    if (s.hold >= HOLD) return endSauna(g, k, true, say(['"Nyt on löylyt." The regulars nod. You are one of them now.', 'They leave before you do. The older one pats your shoulder.']))
    if (s.sisu <= 0) return endSauna(g, k, false, say(['You cannot take it. Out, red as a lobster.', 'Your sisu runs out before the heat does.']))
}

// Picking a design, then breathing between strokes. A breath while the
// needle is down moves your arm.
function inkInput(g: Game, k: Kurvi, id: ActionId) {
    const ink = k.ink
    if (k.stage === 'menu') {
        if (id === 'leave') {
            k.stage = 'done'
            k.doneAt = g.time - 1
            return
        }
        const design = Number(id[3])
        if (!FLASH[design]) return
        ink.design = design
        ink.marks = FLASH[design].strokes.map(() => null)
        k.stage = 'play'
        g.cues.push('click')
        g.caption = `The ${FLASH[design].name}. Lin presses the stencil on your forearm. "Breathe when I lift. Not when I draw."`
        return
    }
    if (k.stage !== 'play' || id !== 'breathe') return
    const n = needle(ink.t)
    k.at = g.time
    if (n.down) {
        smudge(g, k, n.i, say(['You breathe in. Your arm moves with it. "Ai."', 'A breath, right on the line. Lin sighs.']))
        return
    }
    if (ink.breathed) {
        k.good = true
        g.caption = say(['Already calm. Hold.', 'Easy. One breath is enough.'])
        return
    }
    ink.breathed = true
    ink.sting = Math.max(0, ink.sting - BREATH)
    k.good = true
    g.cues.push('hiss')
}

function smudge(g: Game, k: Kurvi, i: number, caption: string) {
    const ink = k.ink
    if (ink.marks[i] !== null && ink.marks[i] !== undefined) return
    ink.marks[i] = 'smudge'
    k.good = false
    g.cues.push('thud')
    g.caption = caption
}

// The needle runs its strokes; the sting builds while it is down, and too
// much of it is a flinch.
function inkStep(g: Game, k: Kurvi, dt: number) {
    const ink = k.ink
    const before = needle(ink.t)
    ink.t += dt
    const now = needle(ink.t)
    const strokes = ink.marks.length
    if (now.down && now.i < strokes) {
        ink.sting += (STING + now.i * 0.03) * (g.drunk ? 1.22 : g.flags.includes('sauna') ? 0.85 : 1) * dt
        if (ink.sting >= 1 && ink.marks[now.i] === null) {
            k.at = g.time
            smudge(g, k, now.i, say(['It stings. You flinch. A wobble in the line.', 'Too much. Your arm jumps. "Hold STILL."']))
            ink.sting = 0.45
        }
    }
    // A stroke just finished: clean, unless something went wrong on it.
    if (before.down && !now.down && before.i < strokes) {
        if (ink.marks[before.i] === null) ink.marks[before.i] = 'clean'
        ink.breathed = false
        if (before.i === strokes - 1) {
            const clean = ink.marks.filter((m) => m === 'clean').length
            k.score = clean
            k.good = clean >= strokes - 1
            k.stage = 'done'
            k.doneAt = g.time
            g.cues.push(k.good ? 'ok' : 'fail')
            g.caption = k.good
                ? say(['Lin wipes it down and wraps it in film. "Good arm."', '"Hǎo." Lin holds it up to the lamp. Clean lines.'])
                : say(['"It is art," Lin says, wrapping it. It is something.', 'Wobbly. Lin shrugs. "Come back sober, I fix it."'])
        }
    }
}

function kurviInput(g: Game, id: ActionId) {
    const k = g.kurvi
    if (!k) return
    if (k.place === 'tattoo') return inkInput(g, k, id)
    if (k.place === 'sauna') {
        if (k.stage !== 'play') return
        if (id === 'loyly') return loyly(g, k)
        return endSauna(g, k, false, say(['You step out for air. The regulars stay.', 'Out to cool off. The regulars do not even look.']))
    }
    if (k.place === 'kiosk') return kioskInput(g, k, id)
    if (k.place === 'pesula') {
        if (k.stage === 'play') washInput(g, k, id)
        return
    }
    if (k.place === 'kebab') {
        if (k.stage === 'play') k.lane = Number(id[4])
        return
    }
    if (k.place === 'pizza' && k.stage === 'oven' && id === 'pull') return pullPizza(g, k)
    if (k.stage !== 'play') return
    k.at = g.time
    if (k.place === 'pizza') {
        const on = id === 'yes'
        const topping = k.toppings[k.n]
        k.good = on === k.want.includes(topping)
        g.cues.push(k.good ? 'ok' : 'thud')
        g.caption = on ? `${topping} on.` : `No ${topping.toLowerCase()}.`
        if (k.good) k.score += 1
        k.n += 1
        k.shownAt = g.time
        if (k.n < k.toppings.length) return
        k.stage = 'oven'
        g.caption = say(['Into the oven. Pull it out golden.', 'In it goes. Watch the crust.'])
        return
    }
    const poured = Number(id[4])
    k.good = poured === k.round[k.n]
    g.cues.push(k.good ? 'ok' : 'fail')
    g.caption = k.good
        ? `${k.drinks[poured].name}. ${say(['Right.', 'Yes.', 'Cheers from the table.', ''])}`.trim()
        : `${k.drinks[poured].name}? They wanted ${k.drinks[k.round[k.n]].name}.`
    if (k.good) {
        k.score += 1
        k.n += 1
    }
    if (k.good && k.n < k.round.length) return
    k.stage = 'done'
    k.doneAt = g.time
}

function pullPizza(g: Game, k: Kurvi) {
    k.at = g.time
    k.good = k.bake >= GOLDEN[0] && k.bake <= GOLDEN[1]
    g.cues.push(k.good ? 'ok' : 'thud')
    g.caption = k.good ? say(['Golden.', 'Perfect crust.']) : k.bake < GOLDEN[0] ? say(['Pale. Doughy in the middle.', 'Too soon. Floppy.']) : say(['Burnt.', 'Black at the edges.'])
    k.stage = 'done'
    k.doneAt = g.time
}

// The slices that reach the pita line this frame.
function catchSlices(g: Game, k: Kurvi) {
    for (const d of k.drops) {
        if (d.done || g.t < d.at + DROP_FALL) continue
        d.done = true
        const caught = d.lane === k.lane
        k.at = g.time
        k.good = caught && d.kind === 'meat'
        if (caught && d.kind === 'meat') {
            k.score += 1
            g.cues.push('ok')
        } else if (caught && d.kind === 'chili') {
            g.flags.push('hot')
            g.caption = say(['A chili. Extra hot now.', 'Chili in the pita. Your eyes water already.'])
        } else if (caught) g.caption = say(['An onion ring. Fine.', 'Onion. The cook shrugs.'])
        else if (d.kind === 'meat') {
            g.cues.push('thud')
            g.caption = say(['On the counter.', 'Missed. The cook sighs.', 'That one is for the floor.'])
        }
    }
    if (k.drops.every((d) => d.done)) {
        k.stage = 'done'
        k.doneAt = g.time
    }
}

// What each place gives you, by how the game went, and the way back out.
function leaveKurvi(g: Game) {
    const k = g.kurvi
    if (!k) return
    g.kurvi = null
    let back = ''
    g.phoneUp = false
    if (k.place === 'sauna') {
        // A good sauna sweats the shots out, and one regular drives a bus.
        if (k.score) {
            g.flags.push('sauna')
            g.drunk = false
            back = `Out and dressed, clean and calm${g.went.includes('bar') ? ', the shots sweated out' : ''}. The older regular drives a night bus. "Get in at the front."`
        } else back = say(['Out, steaming, a bit ashamed.', 'You cool off on the bench outside. Next time.'])
        // In foil on the stove, the way sausages go.
        if (g.kebab) {
            combo(g, 'hotkebab')
            g.slices = Math.min(3, g.slices + 1)
            back += ' The kebab went on the stove in foil, like a sausage. It is hot again, and better.'
        }
    } else if (k.place === 'tattoo') {
        const design = FLASH[k.ink.design].name
        if (!k.ink.marks.some((m) => m !== null)) back = 'You leave the studio. Lin goes back to her drawing.'
        else if (k.good) {
            // Lin's flatmate runs the kontrollit chat: tonight, its tips are right.
            g.flags.push('inked')
            back = `A fresh ${design} under cling film. Lin's flatmate runs the kontrollit chat. "Tonight it does not lie."`
        } else back = `A wobbly ${design} under cling film. It will heal. Mostly.`
    } else if (k.place === 'pesula') {
        g.cash += k.score
        const cat = k.washes.some((w) => w.open && w.kind === 'cat')
        back =
            k.score > 0
                ? `${euro(k.score)} in coins, for a ticket machine.${cat ? ' And you met a cat.' : ''}`
                : cat
                  ? 'No coins. A cat, though.'
                  : say(['No coins. Some lint.', 'Nothing but warm air.'])
    } else if (k.place === 'kiosk') {
        const won = scratchWin(k)
        if (k.score === -1) back = 'A paper ticket in your pocket.'
        else if (!k.cells.length) back = 'You leave the kiosk. The clerk goes back to the crossword.'
        else if (won === 'ticket') {
            g.ticket = true
            g.ticketFrom = 'cash'
            back = 'Three tickets. The clerk prints you a real one, free.'
        } else if (won === 'gull') {
            g.cash += 5
            back = 'Three gulls. 5,00 € in cash.'
        } else if (won === 'kebab') {
            g.kebab = true
            g.slices = 2
            back = 'Three kebabs. A voucher, cashed next door. A kebab to go.'
        } else if (won === 'sauna') {
            g.flags.push('voucher')
            back = g.went.includes('sauna') ? 'Three saunas. A sauna voucher. You have just been.' : 'Three saunas. A sauna voucher. It is round the corner.'
        }
        else back = say(['Nothing. The clerk has seen it all before.', 'No three of anything. Of course.'])
    } else if (k.place === 'kebab') {
        // Meat caught, of seven, as a kebab from none to the best.
        k.score = k.score >= 6 ? 3 : k.score >= 4 ? 2 : k.score >= 1 ? 1 : 0
        g.slices = k.score
        g.kebab = k.score > 0
        if (!g.kebab) g.lostKebab = 'floor'
        back = [
            say(['The kebab slides off the counter, onto the floor. No kebab.', 'You drop it. Face down. The cook mops in silence.']),
            say(['Mostly onion, to go.', 'A thin kebab to go.']),
            say(['A kebab to go.', 'A decent kebab to go.']),
            say(['Extra meat. The cook is proud of you.', 'A perfect kebab. The cook wipes a tear.']),
        ][k.score]
    } else if (k.place === 'pizza') {
        const burnt = k.bake > GOLDEN[1]
        const perfect = k.score === k.toppings.length && k.good
        if (perfect) g.clock -= 1
        else if (burnt || k.score <= 2) g.clock += 1
        back = perfect
            ? `A perfect ${k.order}. On the house, and quick.`
            : burnt
              ? say(['Burnt. The cook makes another. A minute.', 'Charcoal. You eat it anyway. Slowly.'])
              : k.score <= 2
                ? `The cook takes one look and redoes the ${k.order}. A minute.`
                : say(['Slice eaten.', 'Not bad. Gone in four bites.'])
        // A good one leaves with you: the rest of it, in a box.
        if (!burnt && k.score > 2) {
            g.flags.push('box')
            back += ' The rest goes in a box.'
        }
    } else {
        g.drunk = true
        g.drunkAt = g.time
        const won = k.score === k.round.length
        if (won) g.cash += 1
        else g.clock += 2
        back = won
            ? `Right round. Two ${g.drink.name}s in, and a euro "for the tram".`
            : `Wrong round. They make you sing. Two ${g.drink.name}s in anyway.`
    }
    if (g.codeAt === k.place) {
        g.code = true
        const on = { kebab: 'the receipt', pizza: 'the box', bar: 'a beer coaster', kiosk: 'the receipt', pesula: 'a sticker on a dryer', sauna: 'a towel ticket', tattoo: 'the aftercare leaflet' }[k.place]
        back += ` On ${on}: a free scooter ride code.`
    }
    const caption = `${clockText(g.clock)}. ${back} ${g.code ? 'Metro, tram, bus, bike or scooter?' : 'Metro, tram, bus or the bike?'}`
    // A tattoo gets its close-up under the lamp, and a clean one a message from the chat.
    if (k.place === 'tattoo' && k.ink.marks.some((m) => m !== null)) {
        g.lastInk = k.ink
        const design = FLASH[k.ink.design].name
        const shots: Shot[] = [
            {
                id: 'inked',
                dur: 2.8,
                caption: k.good ? `Lin holds your arm up to the lamp. A ${design}, clean lines, shining under the film.` : `Lin holds your arm up to the lamp. The ${design} has opinions of its own.`,
                cue: k.good ? 'ok' : 'thud',
            },
        ]
        if (k.good) shots.push({ id: 'tip', dur: 3.2, caption: 'A message from the kontrollit chat. Lin\'s flatmate runs it.', cue: 'buzz' })
        return cut(g, shots, (g) => {
            enter(g, 'intro', caption)
            g.t = CHOOSE + 0.5
        })
    }
    // Every other place gets one shot of what you came away with, unless
    // you only looked in at the kiosk.
    const street = (g: Game) => {
        enter(g, 'intro', caption)
        g.t = CHOOSE + 0.5
    }
    if (k.place === 'tattoo' || (k.place === 'kiosk' && k.score !== -1 && !k.cells.length)) return street(g)
    g.left = k
    cut(g, [{ id: 'leave', dur: 2.3, caption: back }], street)
}

/** The question on the phone, once the intro has had its say. */
const askWay = (g: Game) => (g.home ? 'Night bus or the bike?' : 'Metro, tram, bus or the bike?')

function choose(g: Game, mode: Mode | 'scooter') {
    // The scooter rides the bike lane, so to the rest of the game it is a bike.
    if (mode === 'scooter') {
        g.mode = 'bike'
        g.scooter = true
        g.clock += 1
        g.bike = makeBike(g)
        const box = g.flags.includes('box') ? ' The pizza box rides on the handlebars.' : ''
        if (box) combo(g, 'pizzabox')
        return cut(g, [{ id: 'scan', dur: 2.6, caption: `You type in the free code. Unlocked. Battery ${g.bike.battery}%.${box}` }], startBike)
    }
    g.scooter = false
    g.mode = mode
    // A minute to the platform or the stop, or to get the lock off. The
    // metro goes straight down to the platform.
    g.clock += 1
    if (mode === 'bike' && g.home) {
        return cut(
            g,
            [
                { id: 'lock', dur: 2.8, caption: 'Your bike, where you left it at six. Mostly.' },
                { id: 'saddle', dur: 2.2, caption: 'The saddle is wet. Your legs are not sure.' },
            ],
            startBike
        )
    }
    if (mode === 'bike') {
        return cut(
            g,
            [
                { id: 'lock', dur: 2.8, caption: 'Your bike. Locked outside the station since August.' },
                { id: 'saddle', dur: 2.2, caption: 'The saddle is wet. It is always wet.' },
            ],
            startBike
        )
    }
    const where = g.home
        ? { metro: '', tram: '', bus: 'Night bus stop by the station. Others are waiting, eating.' }
        : { metro: 'Sörnäinen. Westbound platform.', tram: 'Tram stop on Hämeentie.', bus: 'Bus stop on Hämeentie.' }
    toPlatform(g, where[mode])
}

function toPlatform(g: Game, caption: string) {
    g.aboard = false
    g.player = freshPlayer()
    g.stalled = false
    g.spotted = false
    fillCar(g)
    makeCrowd(g, 1 + Math.floor(g.rand() * 3) + (g.rush ? 2 : 0), 0)
    // One team per car: vests only wait on the platform for an empty one.
    if (!g.crew.length && g.rand() < waitingOdds(g, g.at)) addPlatformCrew(g)
    g.tip = trainTip(g)
    g.tipAt = g.time
    g.cues.push('buzz')
    enter(g, 'platform', caption)
}

function toDoors(g: Game, caption: string) {
    g.closeAt = OPEN + DWELL + CHIME
    g.chimed = false
    g.spotted = false
    g.bounced = false
    g.waved = false
    enter(g, 'doors', caption)
}

/** Seconds into the door timeline, also while the bus driver checks you at the door. */
export function doorClock(g: Game) {
    if (g.phase === 'doors') return g.t
    if ((g.phase === 'check' || g.phase === 'ticket') && g.checkFrom === 'driver') return g.rideT
    return null
}

export function doorOpen(g: Game) {
    const t = doorClock(g)
    if (t === null || t < ARRIVE) return 0
    if (t < OPEN) return (t - ARRIVE) / (OPEN - ARRIVE)
    if (t < g.closeAt) return 1
    return Math.max(0, 1 - (t - g.closeAt) / SHUT)
}

// The door buttons work from the moment the vehicle appears until the doors
// are nearly shut. Closing doors bounce back open for you once per stop.
const canJump = (g: Game) =>
    g.phase === 'doors' &&
    !g.player.asleep &&
    !g.player.jumping &&
    g.player.queued === null &&
    (g.t < OPEN || (doorOpen(g) > 0.3 && !(g.bounced && g.t > g.closeAt)))

/** How much of the time to get through the doors is left, 1 to 0, while the door buttons work. Null otherwise. */
export function doorsLeft(g: Game): number | null {
    if (!canJump(g)) return null
    if (g.t < OPEN) return 1
    // The buttons stop once the doors are 0.3 open, part way into SHUT.
    const end = g.closeAt + SHUT * 0.7
    return Math.max(0, Math.min(1, (end - g.t) / (end - OPEN)))
}

// Pressed before the doors open, the jump waits for them.
function press(g: Game, door: number) {
    if (g.t < OPEN) {
        g.player.queued = door
        g.caption = g.aboard ? 'You wait by the door.' : 'You step up to the door.'
        return
    }
    jump(g, door)
}

function jump(g: Game, door: number) {
    if (g.t > g.closeAt) {
        g.bounced = true
        g.closeAt = g.t + 0.9
        g.heat = Math.min(3, g.heat + 1)
        g.caption = say(['The doors bounce back open. Everyone looks.', 'Your bag in the doors. They open again. Sighs.'])
        g.cues.push('chime')
    }
    g.player.door = door
    g.player.jumping = true
    g.player.jump = 0
}

// Out of hiding. Whoever walked past you before can see you now.
function standUp(g: Game) {
    g.player.hidden = false
    for (const i of g.crew) i.passed = false
}

// Back on the platform or the stop, in sight of any vests waiting there.
function stepOff(g: Game) {
    g.aboard = false
    g.player.slot = g.player.x = 5
    if (waiting(g).length && g.t < BOARD + BOARD_WALK) {
        g.spotted = true
        g.caption = `The vests on the ${line(g).place} watch you step off.`
    }
}

function land(g: Game) {
    g.player.jumping = false
    g.player.jump = 0
    standUp(g)
    if (g.aboard) return stepOff(g)
    g.aboard = true
    g.everAboard = true
    // Back on board, out of sight of the vests outside.
    g.spotted = false
    g.player.slot = g.player.x = g.player.door
    if (g.mode !== 'bus') return
    if (g.flags.includes('sauna')) {
        g.flags.push('driver')
        g.caption = 'The driver is the regular from the sauna. A nod. In you go.'
        return
    }
    if (g.player.door === 1) return startDriverCheck(g, 'The driver looks up.')
    if (g.rand() < 0.4 + 0.1 * g.heat) return startDriverCheck(g, 'The driver saw you in the mirror.')
    g.flags.push('driver')
    g.caption = 'In through the middle. The driver is busy.'
}

function depart(g: Game) {
    if (g.aboard) {
        if (g.at === lastStop(g)) {
            g.clock += line(g).rideMin + 5
            const past = g.long ? 'Ruoholahti' : 'Kamppi'
            const missed = g.player.asleep ? 'Slept through the stop.' : 'Missed the stop.'
            g.note = g.mode === 'metro' ? `${missed} Walked back from ${past}.` : `${missed} Walked back.`
            return finish(g, arrival(g))
        }
        return startRide(g)
    }
    if (g.at === lastStop(g) || g.spotted) return toExit(g)
    const { vehicle, waitMin } = line(g)
    const caption = g.waved ? wavedOff(g) : `Next ${vehicle} in ${waitMin} min.`
    g.clock += waitMin
    g.crew = []
    toPlatform(g, caption)
}

// As the one you let go pulls out, you see whether it was worth the wait.
function wavedOff(g: Game) {
    const { vehicle, waitMin } = line(g)
    const plain = g.crew.find((i) => i.aboard && i.plain)
    if (plain) {
        g.flags.push('waved')
        return `It pulls out. In the window, the ${plain.look.tag} stands up with a reader. Next ${vehicle} in ${waitMin} min.`
    }
    if (g.crew.some((i) => i.aboard)) {
        g.flags.push('waved')
        return `It pulls out with the vests on board. Next ${vehicle} in ${waitMin} min.`
    }
    return say([`It pulls out. Nobody on it checked anything. ${waitMin} minutes, for nothing.`, `It pulls out, empty of vests. Next ${vehicle} in ${waitMin} min.`])
}

function startRide(g: Game) {
    g.crew = g.crew.filter((i) => i.aboard)
    const fresh = g.crew.filter((i) => !i.active)
    for (const i of g.crew) i.active = true
    if (fresh.length) g.stalled = false
    g.sweep = g.crew.some((i) => hasWork(g, i))
    g.segment = line(g).segment[g.at]
    g.rideFrom = g.clock
    g.goTalk = null
    // Now and then a coin on the floor, somewhere down the car.
    const spot = firstSlot(g) + Math.floor(g.rand() * (SLOTS - firstSlot(g)))
    g.coin = g.rand() < 0.35 && spot !== g.player.slot ? spot : null
    const next = g.at + 1
    if (!g.crew.length && g.rand() < waitingOdds(g, next)) addPlatformCrew(g)
    g.tip = stationTip(g, next)
    g.tipAt = g.time
    g.cues.push('buzz', 'announce')
    const { name: coming, sv } = stopsOf(g)[next]
    let caption = say([`Next: ${coming}.`, `Seuraavana ${coming}. Nästa ${sv}.`, `Next stop, ${coming}.`])
    if (g.sweep) caption = fresh.length ? 'The vests start checking.' : 'The check goes on.'
    enter(g, 'ride', caption)
    const plain = fresh.find((i) => i.plain)
    if (!plain) return
    // Plain clothes give themselves away in close-up, then the ride goes on.
    const reveal = 'Two riders stand up. Lanyards out. Ticket inspection.'
    cut(g, [{ id: 'badge', dur: 1.8, caption: reveal, cue: 'reveal' }], (g) => {
        enter(g, 'ride', reveal)
        g.bubble = { id: plain.id, text: 'LIPUNTARKASTUS!', until: g.time + 2 }
    })
}

// Somebody on board says something now and then, alone or to the person
// next to them. It is only for the look of the ride, so it draws from
// Math.random and leaves the seeded run, and the daily, as they were.
const CHATTER: readonly (readonly string[])[] = [
    ['SACAPUNTAS.'],
    ['SACAPUNTAS!'],
    ['SACAPUNTAS.', 'BLESS YOU.'],
    ['SACAPUNTAS.', 'SACAPUNTAS.'],
    ['VIVA LA GERMANIDAD!'],
    ['VIVA LA GERMANIDAD!', 'VIVA!'],
    ['NO NIIN.'],
    ['JOO JOO.'],
    ['PERKELE.'],
    ['ÄLÄ NYT.'],
    ['MITÄ KUULUU?', 'EI MITÄÄN.'],
    ['KYLMÄ.', 'NIIN ON.'],
    ['ONKS SULLA LIPPU?', 'EI.'],
    ['MOI.', 'MOI MOI.'],
    ['NO MEN HEJ!'],
    ['JA JA.'],
    ['FÖRLÅT.'],
    ['FRYSER DU?', 'JA.'],
    ['HAR DU BILJETT?', 'NEJ.'],
    ['VAD SA DU?', 'SACAPUNTAS.'],
    ['HEJ.', 'HEJ HEJ.'],
    // Göteborgska.
    ['HÖRRU!', 'VA?'],
    ['ÅH VA GÔTT.'],
    ['GÔRBRA!'],
    ['ENTE DÄ.'],
    ['TJENA KOMPIS!', 'TJENA TJENA.'],
    ['E DE SPÅRVAGN HÄR?', 'JA, HÖRRU.'],
]

function chatter(g: Game) {
    if (g.t < 0.6) {
        g.chat = []
        g.chatAt = -1
        return
    }
    if (g.chatAt < 0) {
        g.chatAt = Infinity
        const awake = g.riders.filter((r) => !r.look.asleep)
        if (!awake.length || Math.random() > 0.55) return
        const talk = CHATTER[Math.floor(Math.random() * CHATTER.length)]
        const first = awake[Math.floor(Math.random() * awake.length)]
        // The reply comes from whoever stands or sits nearest.
        const second = awake
            .filter((r) => r !== first)
            .sort((a, b) => Math.abs(a.slot - first.slot) - Math.abs(b.slot - first.slot))[0]
        if (talk.length > 1 && !second) return
        g.chat = talk.map((text, n) => ({ id: (n % 2 ? second : first).id, text }))
        g.chatAt = g.time
    }
    if (g.bubble || g.time < g.chatAt) return
    const said = g.chat.shift()
    if (!said) return
    if (g.riders.some((r) => r.id === said.id)) g.bubble = { ...said, until: g.time + SAY }
    g.chatAt = g.time + SAY + REPLY
}

// What people in the car say when you talk to them: the bubble, then what
// it meant. A few of them give you something.
const TALKS: { say: string; caption: string; gift?: 'coin' }[] = [
    { say: 'MOI.', caption: 'A nod. That is the whole conversation. Very Finnish.' },
    { say: 'SALMIAKKI?', caption: 'You take one. Your face does something on its own.' },
    { say: 'STOCKAN KELLO?', caption: 'Meeting someone under the Stockmann clock. Not you.' },
    { say: 'SAUNA TONIGHT?', caption: 'An invitation to a sauna. In Finland that is small talk.' },
    { say: 'HIFK WON.', caption: 'You nod like you watched it.' },
    { say: 'ALKO CLOSED AT 9.', caption: 'They hold up an empty tote bag. Alko closes at nine.' },
    { say: 'MÖKKI ON FRIDAY.', caption: 'Off to the summer cottage. No power, no water. They cannot wait.' },
    { say: 'KORVAPUUSTI?', caption: 'Half a cinnamon bun, offered. You take it.' },
    { say: 'SUOMENLINNA?', caption: 'A tourist looking for the Suomenlinna ferry. Wrong side of town.' },
    { say: 'KYLMÄ.', caption: '"Cold." It is Helsinki in October. They are right.' },
    { say: 'LONKERO?', caption: 'An open can of lonkero, offered. You pass. Probably wise.' },
    { say: 'PERKELE.', caption: 'They dropped their phone. One word covers it.' },
    { say: 'VAPPU SOON!', caption: 'A white student cap. In October. Vappu is in May.' },
    { say: 'TÄÄ ON MUN.', caption: '"This is my stop." It is not. They stay on.' },
    { say: 'NO NIIN.', caption: '"No niin." Hello, goodbye and well then, in two words.' },
    { say: 'ONKS LIPPU?', caption: '"Got a ticket?" Just asking, they say. Just asking.' },
    { say: 'LINNANMÄKI!', caption: 'A kid with a balloon from the amusement park. Still buzzing.' },
    { say: 'HERE. FOR A TICKET.', caption: 'A grandma presses 50 cents into your hand. "Buy a ticket."', gift: 'coin' },
    { say: 'KEEP IT.', caption: 'Someone finds a euro in their coat and gives it to you. Lucky night.', gift: 'coin' },
]

// The first slot you can stand in: on the bus, slot 0 is the driver's.
const firstSlot = (g: Game) => (g.mode === 'bus' ? 1 : 0)

/** Who in the car you have not talked to yet, nearest first. */
function talkers(g: Game) {
    return g.riders
        .filter((r) => !g.talked.includes(r.id))
        .sort((a, b) => Math.abs(a.slot - g.player.slot) - Math.abs(b.slot - g.player.slot))
}

function talk(g: Game, r: Rider) {
    g.goTalk = null
    g.talked.push(r.id)
    g.chat = []
    r.face = r.slot > g.player.slot ? -1 : 1
    g.cues.push('talk')
    if (r.look.asleep) {
        g.bubble = { id: r.id, text: 'HM? ZZZ.', until: g.time + 1.8 }
        g.caption = 'You wake someone up. They fall straight back asleep.'
        return
    }
    g.met ??= { ...r.look, phone: false, asleep: false }
    // Some people are a conversation of their own: the dog, the guitar, the pram.
    if (r.look.dog && !g.flags.includes('dog')) {
        g.flags.push('dog')
        g.bubble = { id: r.id, text: 'HAU.', until: g.time + 2.4 }
        g.caption = 'You say hello to the dog first. The dog approves. Its owner adds you to the good kontrollit chat, the one that is right.'
        return
    }
    if (r.look.guitar && !g.flags.includes('guitar')) {
        g.flags.push('guitar')
        g.heat = Math.max(0, g.heat - 1)
        g.cues.push('note0', 'note2')
        g.bubble = { id: r.id, text: 'ANY REQUESTS?', until: g.time + 2.4 }
        g.caption = 'A busker on the way home. You ask for something loud. Half the car looks at them now, and nobody at you.'
        return
    }
    if (r.look.pram && !g.flags.includes('pram')) {
        g.flags.push('pram')
        g.bubble = { id: r.id, text: '...', until: g.time + 2.4 }
        g.caption = 'The baby in the pram looks at you for a long time. It knows. It says nothing. Babies ride free.'
        return
    }
    // The kebab in your hand is a conversation. One bite buys you a friend
    // who stands between you and the vests.
    if (g.kebab && !g.flags.includes('combo:bite') && Math.random() < 0.4) {
        combo(g, 'bite')
        g.slices = Math.max(1, g.slices - 1)
        g.bubble = { id: r.id, text: 'A BITE?', until: g.time + 2.4 }
        if (g.heat > 0) {
            g.heat -= 1
            g.caption = 'They ask for a bite of the kebab. You give one. They stand in front of you after that. Less attention on you.'
        } else {
            g.cash += 0.5
            g.cues.push('coin')
            g.caption = 'They ask for a bite of the kebab. You give one. They insist on 50 cents for it.'
        }
        return
    }
    // Everyone in Kallio knows whose work that is.
    if (g.lastInk && !g.flags.includes('combo:inktalk') && Math.random() < 0.4) {
        combo(g, 'inktalk')
        g.bubble = { id: r.id, text: 'LIN?', until: g.time + 2.4 }
        g.caption = `They see the cling film. "Lin did that? She did mine." A sleeve comes up. You have something in common now.`
        return
    }
    // Gifts once a run at most.
    const pool = TALKS.filter((t) => !t.gift || !g.flags.includes('gift'))
    const line = pool[Math.floor(Math.random() * pool.length)]
    g.bubble = { id: r.id, text: line.say, until: g.time + 2.4 }
    g.caption = line.caption
    if (line.gift) {
        g.flags.push('gift')
        g.cash += line.say === 'KEEP IT.' ? 1 : 0.5
        g.cues.push('coin')
    }
}

// Walk over to someone and talk once you are next to them.
function talkTo(g: Game, r: Rider) {
    if (Math.abs(r.slot - g.player.slot) <= 1) return talk(g, r)
    const side = r.slot > g.player.slot ? -1 : 1
    g.player.slot = Math.max(firstSlot(g), Math.min(SLOTS - 1, r.slot + side))
    g.player.hidden = false
    g.goTalk = r.id
}

function walk(g: Game, to: number) {
    g.player.slot = Math.max(firstSlot(g), Math.min(SLOTS - 1, to))
    g.player.hidden = false
    g.goTalk = null
}

function arrive(g: Game) {
    g.at += 1
    g.sweep = false
    g.riders = g.riders.filter((r) => r.claimed || g.rand() > 0.2)
    const joining = Math.floor(g.rand() * 3)
    for (let n = 0; n < joining; n++) {
        const door = pick(g, DOORS)
        if (g.riders.filter((r) => r.slot === door).length < 2) {
            g.riders.push(rider(g, door, false, g.rand() < 0.5 ? 1 : -1, g.rand() < 0.5 ? -3 : 3))
        }
    }
    for (const i of g.crew) if (i.aboard && i.busy <= 0 && !hasWork(g, i)) i.leaving = true
    makeCrowd(g, Math.floor(g.rand() * 2), 1 + Math.floor(g.rand() * 2) + (g.rush ? 2 : 0))
    const { name, note } = stopsOf(g)[g.at]
    const off = g.at === lastStop(g) ? ' Get off here.' : ''
    // Asleep, you may well sleep through this one too.
    if (g.player.asleep && g.rand() < 0.4) return toDoors(g, `${name}. You sleep through it.`)
    const woke = g.player.asleep
    g.player.asleep = false
    // Standing up to be ready at the nearest door.
    const door = DOORS.reduce((a, b) => (Math.abs(b - g.player.slot) < Math.abs(a - g.player.slot) ? b : a))
    g.player.slot = g.player.x = door
    standUp(g)
    toDoors(g, woke ? `You wake up at ${name}.${off}` : `${name}. ${note}${off}`)
}

function toExit(g: Game) {
    const crew = waiting(g)
    g.crew = crew
    const metro = g.mode === 'metro'
    const caption = crew.length
        ? `Two vests ${metro ? 'by the escalator' : 'at the stop'}.`
        : g.at === lastStop(g)
          ? metro
              ? `Up to ${g.long ? 'Narinkka' : 'the square'}.`
              : `Off at ${g.long ? 'Kamppi' : 'the square'}.`
          : ''
    enter(g, 'exit', caption)
}

// Kaveri waits five minutes past the meeting time, then gives up.
export const GRACE = 5
const arrival = (g: Game): Ending => (g.clock <= g.meet + GRACE ? 'made' : 'late')
/** Minutes before the meeting time you got there; negative when after it. */
export const earlyBy = (g: Game) => g.meet - Math.floor(g.clock)

function finish(g: Game, ending: Ending) {
    g.ending = ending
    g.bubble = null
    g.tip = ''
    if (ending === 'fined' || ending === 'fake') g.paid += 100
    const time = clockText(g.clock)
    const dest = stopsOf(g)[lastStop(g)].name
    const captions: Record<Ending, string> = g.home
        ? {
              made: `${time}. ${dest}. Your door, the code, the stairs. Paid ${euro(g.paid)}.`,
              late: `${time}. ${dest}. Your door. The phone died at ${clockText(g.meet + GRACE)}, with the code in it.`,
              fined: 'Penalty fare: 100,00 €. At three in the morning.',
              fake: 'Penalty fare: 100,00 €. The fake goes in the report.',
          }
        : {
        made: `${time}. ${dest}. ${earlyBy(g) < 0 ? `${-earlyBy(g)} min late. Kaveri waited, arms crossed. ` : ''}Paid ${euro(g.paid)}.`,
        late: `${time}. ${dest}. Kaveri waited until ${clockText(g.meet + GRACE)}. Nobody waiting now.`,
        fined: 'Penalty fare: 100,00 €.',
        fake: 'Penalty fare: 100,00 €. The fake goes in the report.',
          }
    g.cues.push(ending === 'made' ? 'ok' : 'fail')
    const caption = [captions[ending], g.note].filter(Boolean).join(' ')
    // The outro rests on the wide shot, its walk and its slip already done.
    cut(g, epilogue(g, caption), (g) => {
        enter(g, 'outro', caption)
        g.t = REST
    })
}

const REST = 1.6

/** A ticket you paid for yourself: in the app, at the kiosk, or with coins at a machine. */
export const honest = (g: Game) => g.ticket && (g.ticketFrom === 'app' || g.ticketFrom === 'cash')

/**
 * The night as a receipt: what the ride cost, what you paid, and what the
 * rest of it came to. The last line is the only opinion on it.
 */
export function receipt(g: Game): { rows: [string, string][]; foot: [string, string] } {
    const dodged = g.flags.filter((f) => ['ghost', 'story', 'bribe', 'inkpass', 'sleeper', 'talker', 'crowd'].includes(f)).length
    const rows: [string, string][] = [
        ['Single AB', euro(PRICE)],
        ['Paid', euro(g.paid)],
        ['Minutes', String(Math.max(0, Math.round(g.clock - g.start)))],
        ['Detours', String(g.went.length)],
        ['Strangers', String(g.talked.length)],
    ]
    if (dodged) rows.push(['Checks dodged', String(dodged)])
    if (g.flags.includes('other')) rows.push(['Fined instead', '1'])
    if (g.cash > 0) rows.push(['In your pocket', euro(g.cash)])
    const free = g.paid === 0
    const foot: [string, string] = honest(g)
        ? ['You paid your way.', 'Kiitos.']
        : free && g.ending === 'made'
          ? ['Someone paid for', 'this ride. Not you.']
          : free
            ? ['Free, and late. It', 'cost something anyway.']
            : ['Not the ticket. You', 'paid for other things.']
    return { rows, foot }
}

const caught = (g: Game) => g.ending === 'fined' || g.ending === 'fake'

/** How long the wide shot of an ending runs: the walk in, or the slip sliding in. */
export const arriveTime = (g: Game) => (caught(g) ? 3.2 : 2.4)

// The last words: yours on arrival, Kaveri's reply, or Kaveri's messages if
// you are too late. They follow from how the run went.
function lastWords(g: Game) {
    const kebab = g.lostKebab ?? (g.kebab ? 'gull' : null)
    const you = {
        gull: say(['THERE WAS A KEBAB.', 'A GULL. MY KEBAB.']),
        fall: say(['I FELL. THE KEBAB DIED.', 'DONT ASK ABOUT THE KEBAB.']),
        floor: say(['I DROPPED A KEBAB.', 'LONG STORY. ONIONS.']),
        kept: say(['A KONTROLLI ATE MY KEBAB.', 'I BRIBED SOMEONE.']),
    }
    const found = g.found ? lostOf(g) : null
    const kaveri = found
        ? `MY ${found.short.toUpperCase()}!`
        : g.drunk
          ? say(['YOU STARTED WITHOUT ME?', `YOU SMELL LIKE ${g.drink.name.toUpperCase()}.`])
          : earlyBy(g) < 0
            ? say([`I SAID ${clockText(g.meet)}.`, 'FIVE MINUTES. AGAIN.'])
            : say(['KURVI THEN?', 'SAUNA AFTER?', 'KARAOKE?', 'YOU ACTUALLY CAME.'])
    const chats = [
        ['where r u', 'left', 'at kurvi', 'got u a kebab', 'ate it'],
        ['hello??', '10 min', 'im cold', 'going home', 'dont text me'],
        ['u ok?', 'a gull looked at me', 'leaving', 'tomorrow then'],
    ]
    // What you turn up with speaks first: a tattoo, a pizza, a sauna face.
    const brought = g.lastInk
        ? { you: say(['I GOT A TATTOO.', 'LOOK. LIN DID IT.']), kaveri: say(['YOU GOT A WHAT.', 'IN FIFTEEN MINUTES?']) }
        : g.flags.includes('box')
          ? { you: say(['I BROUGHT PIZZA.', 'HALF A PIZZA. FOR YOU.']), kaveri: say(['YOU ARE FORGIVEN.', 'IS IT WARM?']) }
          : g.flags.includes('sauna') && !found
            ? { you: say(['I WENT TO SAUNA.', 'MOI. I AM VERY CALM.']), kaveri: say(['WITHOUT ME?', 'WHY ARE YOU STEAMING.']) }
            : null
    g.said = {
        you: kebab ? you[kebab] : (brought?.you ?? say(['MADE IT.', 'HEI!', 'TA-DAA.', 'MOI MOI.'])),
        kaveri: !kebab && brought && !found ? brought.kaveri : kaveri,
        chat: [...say(chats.map((c) => c.join('|'))).split('|'), ...(found ? [`u found my ${found.short}??`] : [])],
    }
}

// How each ending plays out: the wide shot, then a close-up or a phone.
function epilogue(g: Game, caption: string): Shot[] {
    lastWords(g)
    const shots: Shot[] = [{ id: 'arrive', dur: arriveTime(g), caption }]
    // The honest run: a ticket you bought, and so a ride with nothing to
    // watch for. One long look out of the window before you get there.
    if (honest(g) && g.ending === 'made' && g.mode !== 'bike')
        shots.unshift({
            id: 'window',
            dur: 6,
            caption: say([
                'A ticket in your pocket. Nobody to watch for. For once you look out of the window, and the city goes by.',
                `${euro(PRICE)}, and the ride is only a ride. Lights on the water. You had forgotten it could be this quiet.`,
            ]),
        })
    // Now and then, the other side of the night: the inspectors, off shift.
    const met = g.crew.length > 0 || ['ghost', 'story', 'bribe', 'inkpass', 'sleeper'].some((f) => g.flags.includes(f))
    const shift: Shot[] =
        met && !g.home && Math.random() < 0.45
            ? [
                  {
                      id: 'shift',
                      dur: 4.2,
                      caption: caught(g)
                          ? 'Two stops on, the pair who wrote your slip sit down. Last car, then home. One of them has a night bus to catch, and pays for it.'
                          : 'Somewhere behind you, two inspectors sit down. Four hundred tickets, three fines, cold coffee. Last car, then home.',
                  },
              ]
            : []
    if (caught(g)) return [...shots, ...shift, { id: 'gossip', dur: 3.2, caption: 'The group chat, a minute later.', cue: 'buzz' }]
    shots.push(...shift)
    if (g.home) {
        if (g.scooter) shots.push({ id: 'parked', dur: 2.4, caption: 'You leave it in the middle of the pavement. Like everyone.' })
        shots.push(
            g.ending === 'made'
                ? { id: 'door', dur: 3, caption: say(['Beep. Click. Bed.', 'The code works on the second try.']), cue: 'ok' }
                : { id: 'door', dur: 3.4, caption: 'You sit on the step until someone comes out. Someone comes out at 5:40.' }
        )
        return shots
    }
    // Arrive with a kebab in hand and the square has a gull for it.
    if (g.kebab) {
        g.flags.push('gull')
        shots.push({ id: 'gull', dur: 2.2, caption: say(['A gull.', 'Rautatientori. Gull country.', 'You made it. So did a gull.']) })
    }
    if (g.scooter) shots.push({ id: 'parked', dur: 2.4, caption: 'You leave it in the middle of the pavement. Like everyone.' })
    else if (g.mode === 'bike' && !g.long) shots.push({ id: 'parked', dur: 2.4, caption: 'No rack. You lock it to a stone man.' })
    if (g.ending === 'late') shots.push({ id: 'gone', dur: 3.4, caption: 'Five new messages.', cue: 'buzz' })
    else if (g.long) shots.push({ id: 'shh', dur: 2.8, caption: 'The Chapel of Silence.' })
    else shots.push({ id: 'kurvi', dur: 3, caption: 'Kurvi is where you started.' })
    return shots
}

// ——— Cutscenes ———————————————————————————————————————————————————————

function cut(g: Game, shots: Shot[], then: (g: Game) => void) {
    g.cut = { shots, n: 0, then }
    toShot(g)
}

function toShot(g: Game) {
    const shot = g.cut?.shots[g.cut.n]
    if (!shot) return
    if (shot.cue) g.cues.push(shot.cue)
    enter(g, 'cut', shot.caption)
}

function endCut(g: Game) {
    if (g.cut?.shots.some((s) => s.id === 'gull')) {
        g.kebab = false
        g.lostKebab = 'gull'
    }
    const then = g.cut?.then
    g.cut = null
    then?.(g)
}

export const shotOf = (g: Game) => (g.phase === 'cut' && g.cut ? g.cut.shots[g.cut.n].id : null)

// ——— By bike —————————————————————————————————————————————————————————

function hazard(g: Game, kind: Hazard, d: number): Obstacle {
    const look = kind === 'walker' ? { ...makeLook(g), phone: true, pram: false } : kind === 'door' ? makeLook(g) : null
    return { kind, d, red: kind === 'light' && g.rand() < (g.easy ? 0.3 : 0.6), look, done: null, at: -9 }
}

function makeBike(g: Game): Bike {
    const legs: number[] = []
    const obstacles: Obstacle[] = []
    // Rush hour crowds the lane with people on their phones. The easy run spaces
    // things out, and so does the scooter, which reaches them sooner.
    const gap = (g.easy ? 2.6 : g.rush ? 1.6 : 2) * (g.scooter ? 1.3 : 1)
    let end = 0
    for (let leg = 0; leg < lastStop(g); leg++) {
        const from = end
        end += BIKE_LEGS[leg]
        legs.push(end)
        // The first leg gives you a moment to get going first.
        for (let d = from + (leg ? 1.8 : 3.2); d < end - 1.6; d += gap + g.rand() * 0.8) {
            obstacles.push(hazard(g, g.rush && g.rand() < 0.3 ? 'walker' : pick(g, HAZARDS[leg]), d))
        }
        obstacles.push(hazard(g, 'light', end - 0.5))
    }
    return {
        s: 0,
        legs,
        obstacles,
        hold: 0,
        hopAt: -9,
        hopLen: HOP,
        battery: 18 + Math.floor(g.rand() * 13),
        throttleAt: -9,
        ringAt: -9,
        brakeAt: -9,
        downAt: -9,
        reds: 0,
        stops: 0,
    }
}

/** The leg along Kaisaniemi park: a slow zone for scooters. */
export const parkLeg = (g: Game) => (g.home ? 0 : 2)

// Lane seconds per second: faster on the scooter, slower when its battery is flat.
export function bikeSpeed(g: Game, bike: Bike) {
    if (!g.scooter) return 1
    if (bike.battery <= 0) return KICK_SPEED
    if (g.at === parkLeg(g)) return 1
    return g.time - bike.throttleAt < THROTTLE ? THROTTLE_SPEED : SCOOTER_SPEED
}

function startBike(g: Game) {
    g.bike ??= makeBike(g)
    g.tip = `police on bikes at ${stopsOf(g)[lastStop(g)].nick}`
    g.tipAt = g.time
    g.cues.push('buzz')
    const road = g.home ? 'Past the station, wobbling.' : 'Down Hämeentie.'
    enter(g, 'bike', g.scooter ? `${road} On a rental. Swerve, bell, brake, throttle.` : `${road} Hop, bell, brake.`)
}

const SAVES: Record<Hazard, string[]> = {
    tracks: ['Over the tram tracks.', 'Across the rails, at an angle. Like a local.'],
    scooter: ['Over a scooter someone left in the lane.', 'A scooter, dumped mid-lane. Over it.', 'Hop. Another abandoned scooter.'],
    puddle: ['Over the puddle.', 'You clear the puddle. Dry socks, for now.'],
    walker: ['They jump back onto the pavement.', 'Pling. They step aside without looking up.', 'A sorry, a pling, a gap.'],
    gull: ['The gull steps aside. Slowly.', 'The gull moves. It wanted to anyway.'],
    door: ['A car door swings open. You stop in time.', 'A door, an inch away. Brakes.'],
    light: ['Red. You wait.', 'Red. You wait like a Finn.', 'Red. Nobody coming. You wait anyway.'],
}

// Small wheels do not hop. On the scooter you go round things instead.
const SWERVES: Partial<Record<Hazard, string[]>> = {
    tracks: ['Across the rails at an angle. Small wheels, big respect.', 'Round the tram track, the long way.'],
    scooter: ['Round a scooter someone left. Same company as yours.', 'Round another dumped scooter. Professional courtesy.'],
    puddle: ['Round the puddle.', 'A swerve, and the puddle stays a puddle.'],
}

const FALLS: Partial<Record<Hazard, string[]>> = {
    tracks: ['Front wheel in the tram track. Down you go.', 'The tram track takes your front wheel.'],
    scooter: ['Over the scooter, the hard way.', 'You and the scooter, both on the ground.'],
    walker: ['You both step the same way. Twice. Down.', 'Phone person, no pling. Down.'],
    door: ['Into the car door. The driver says sorry. You say sorry.', 'A car door. You both apologise for a while.'],
}
const SCOOTER_FALLS: Partial<Record<Hazard, string[]>> = {
    tracks: ['Small front wheel, tram track. Over the bars.', 'The tram track eats the little wheel. Down.'],
    scooter: ['Into the other scooter. Both of them beep at you.', 'Scooter into scooter. The app logs it.'],
}

function pedal(g: Game, move: Move) {
    const bike = g.bike
    if (!bike) return
    if (move === 'ring') {
        bike.ringAt = g.time
        g.cues.push('ring')
    }
    // While stopped, only the bell works.
    if (bike.hold > 0 && move !== 'ring') return
    if (move === 'throttle') return throttle(g, bike)
    if (move === 'hop') {
        if (g.time - bike.hopAt < bike.hopLen) return
        bike.hopAt = g.time
        bike.hopLen = HOP
        g.cues.push('hop')
    }
    if (move === 'brake') {
        bike.brakeAt = g.time
        g.cues.push('skid')
    }
    // Faster means further ahead, so reaction time stays the same.
    const reach = REACH[move] * bikeSpeed(g, bike) * (g.easy ? 1.4 : 1) * (g.drunk ? 0.75 : 1)
    const o = bike.obstacles.find(
        (o) =>
            !o.done &&
            NEEDS[o.kind] === move &&
            (o.kind !== 'light' || o.red) &&
            o.d - bike.s >= -0.05 &&
            o.d - bike.s <= reach
    )
    if (!o) {
        // Braking for nothing still costs a moment.
        if (move === 'brake') bike.hold = 0.3
        return
    }
    o.done = 'ok'
    o.at = g.time
    g.caption = say((g.scooter && SWERVES[o.kind]) || SAVES[o.kind])
    // A hop that clears something peaks right over it.
    if (move === 'hop') bike.hopLen = Math.max(0.3, Math.min(0.9, (o.d - bike.s) * 2))
    if (o.kind === 'light') {
        bike.hold = RED
        bike.stops += 1
    }
    if (o.kind === 'door') bike.hold = 0.6
}

function throttle(g: Game, bike: Bike) {
    if (bike.battery <= 0) return
    if (g.at === parkLeg(g)) {
        g.caption = 'Slow zone. The throttle does nothing here.'
        return
    }
    if (g.time - bike.throttleAt < THROTTLE) return
    bike.throttleAt = g.time
    bike.battery = Math.max(0, bike.battery - THROTTLE_COST)
    g.cues.push('whir')
}

// Reached something without the right move.
function hit(g: Game, bike: Bike, o: Obstacle) {
    o.at = g.time
    o.done = 'fail'
    switch (o.kind) {
        case 'light':
            if (!o.red) {
                o.done = 'ok'
                return
            }
            bike.reds += 1
            g.heat = Math.min(3, g.heat + 1)
            g.cues.push('honk')
            g.caption =
                bike.reds >= POLICE_REDS
                    ? 'Another red. Someone in a yellow jacket takes note.'
                    : say(['Through the red. A taxi honks.', 'Through the red. A grandma tuts.', 'Red. You go anyway. A tram dings at you.'])
            return
        case 'puddle':
            g.wet = true
            g.cues.push('splash')
            g.caption = say(['Straight through the puddle. Soaked to the knee.', 'Puddle. Deeper than it looked.', 'Splash. Your socks are a lake now.'])
            return
        case 'gull':
            bike.hold = 0.8
            g.cues.push('thud')
            g.caption = say(['The gull does not move. You go round it.', 'The gull stares you down. You lose.'])
            if (g.kebab) {
                g.kebab = false
                g.lostKebab = 'gull'
                g.flags.push('gull')
                g.caption = say(['The gull takes your kebab and leaves.', 'A swoop, a beak, no kebab.', 'The gull eats better than you tonight.'])
            }
            return
    }
    bike.hold = DOWN
    bike.downAt = g.time
    g.cues.push('crash')
    g.caption = say((g.scooter && SCOOTER_FALLS[o.kind]) || FALLS[o.kind] || [''])
    // The pizza box takes the first fall for you: no minute lost.
    if (g.flags.includes('box')) {
        g.flags.splice(g.flags.indexOf('box'), 1)
        combo(g, 'pizzabox')
        g.caption += ' You land on the pizza box. It was a good pizza. No time lost.'
    } else g.clock += 1
    // Nobody holds on to a kebab in a fall.
    if (g.kebab) {
        g.kebab = false
        g.lostKebab = 'fall'
        g.caption += ` ${say(['The kebab lands face down.', 'The kebab goes one way, you go the other.', 'The kebab does not make it.'])}`
    }
}

function bikeEnd(g: Game) {
    const bike = g.bike
    if (!bike) return
    if (bike.reds === 0 && bike.stops > 0) g.flags.push('reds')
    if (g.ticket) g.flags.push('cycled')
    const done = (g: Game) => finish(g, arrival(g))
    if (bike.reds < POLICE_REDS) return done(g)
    cut(
        g,
        g.scooter
            ? [{ id: 'police', dur: 3, caption: 'Two police on bikes, by the station. "Two reds, on a rental?" A long talk.' }]
            : [
                  { id: 'police', dur: 2.8, caption: 'Two police on bikes, by the station. "Your light?"' },
                  { id: 'lamp', dur: 2.4, caption: 'It blinks once and dies. A warning, and a long talk.', cue: 'click' },
              ],
        (g) => {
            g.clock += POLICE_MIN
            g.note = 'Stopped for the red lights.'
            done(g)
        }
    )
}

function workAt(g: Game, insp: Inspector, slot: number): number | null {
    const r = g.riders.find((r) => r.slot === slot && !r.checked && !r.claimed)
    if (r) return r.id
    if (g.aboard && g.player.slot === slot && !g.player.cleared && !insp.passed) return PLAYER
    return null
}

function nextWork(g: Game, insp: Inspector, dir: 1 | -1): number | null {
    for (let s = Math.round(insp.x) + dir; s >= 0 && s < SLOTS; s += dir) {
        if (workAt(g, insp, s) !== null) return s
    }
    return null
}

const hasWork = (g: Game, insp: Inspector) =>
    workAt(g, insp, Math.round(insp.x)) !== null || nextWork(g, insp, 1) !== null || nextWork(g, insp, -1) !== null

function startCheck(g: Game, insp: Inspector, lead = '') {
    g.checker = insp.id
    g.checkFrom = g.phase === 'exit' ? 'exit' : 'ride'
    g.rideT = g.t
    g.bubble = { id: insp.id, text: 'TICKET, PLEASE.', until: Infinity }
    g.cues.push('beep')
    enter(g, 'check', `${lead} "Ticket, please."`.trim())
}

// The bus driver checks at the front door. They cannot fine you, only send you off.
function startDriverCheck(g: Game, lead: string) {
    g.checker = DRIVER
    g.checkFrom = 'driver'
    g.rideT = g.t
    g.player.slot = g.player.x = 1
    g.bubble = { id: DRIVER, text: 'TICKET?', until: Infinity }
    g.cues.push('beep')
    enter(g, 'check', `${lead} "Ticket?"`)
}

// Back to the open doors after the driver, with time to step on or off.
function backToDoors(g: Game, aboard: boolean, caption: string) {
    g.bubble = null
    g.phase = 'doors'
    g.t = g.rideT
    g.caption = caption
    if (!aboard) stepOff(g)
    // The driver holds the doors for you once per stop, and they chime again
    // before they close. After that the bus leaves on time.
    if (!g.bounced && g.closeAt < g.t + 1.5) {
        g.bounced = true
        g.closeAt = g.t + 1.5
        g.chimed = false
    }
}

function reachPlayer(g: Game, insp: Inspector) {
    if (g.player.asleep) {
        if (g.rand() < 0.65 + luck(g)) {
            insp.passed = true
            g.flags.push('sleeper')
            g.caption = say(['They look at you, and let you sleep.', 'They decide you are not worth waking.', 'A vest shrugs. Let them sleep.'])
            return
        }
        g.player.asleep = false
        return startCheck(g, insp, 'A tap on the shoulder.')
    }
    if (g.player.hidden) {
        const crowd = g.riders.some((r) => r.slot === g.player.slot)
        const calm = g.flags.includes('sauna')
        if (g.rand() < 0.6 - 0.12 * g.heat + (crowd ? 0.1 : -0.2) + (calm ? 0.12 : 0) + luck(g)) {
            insp.passed = true
            g.flags.push('ghost')
            if (calm) combo(g, 'calm')
            const caption = calm
                ? 'Still slow from the sauna, you do not even blink. They walk right past you.'
                : say(['They walk right past you.', 'They step over your feet. Nothing.', 'A vest looks straight through you.'])
            // At floor level: their shoes and the reader go by your face. Then the ride goes on.
            // Once per stretch between stops: the second of a pair only gets the caption.
            const shown = `pass@${g.at}`
            if (g.flags.includes(shown)) {
                g.caption = caption
                return
            }
            g.flags.push(shown)
            const t = g.t
            const shots: Shot[] = [{ id: 'pass', dur: 2.6, caption }]
            // Sometimes the fine you hid from lands two seats on. Once a run.
            const unlucky = g.riders.find((r) => r.seated && !r.checked && !r.look.asleep)
            if (unlucky && !g.flags.includes('other') && Math.random() < 0.4) {
                g.flags.push('other')
                g.other = g.met ?? unlucky.look
                shots.push({
                    id: 'other',
                    dur: 3.6,
                    caption: g.met
                        ? 'Two seats on, they stop. No ticket there either. It is the one you talked to. 100 €. They do not look your way.'
                        : 'Two seats on, they stop at someone else. No ticket there either. 100 €. It was on its way to you.',
                    cue: 'beep',
                })
            }
            cut(g, shots, (g) => {
                enter(g, 'ride', caption)
                g.t = t
            })
            return
        }
        g.player.hidden = false
        g.heat = Math.min(3, g.heat + 1)
        return startCheck(g, insp, 'Found you.')
    }
    startCheck(g, insp)
}

function updateInspector(g: Game, insp: Inspector, dt: number) {
    if (insp.busy > 0) {
        insp.busy -= dt
        if (insp.busy <= 0) {
            const r = g.riders.find((r) => r.id === insp.target)
            if (r) {
                r.checked = true
                r.claimed = false
                r.okAt = g.time
                // Woken up for it.
                r.look.asleep = false
            }
            insp.target = null
            g.cues.push('beep')
        }
        return
    }
    if (insp.goal !== null) {
        const d = insp.goal - insp.x
        const len = dt / (STEP * pace(g))
        if (Math.abs(d) > len) {
            insp.x += Math.sign(d) * len
            return
        }
        insp.x = insp.goal
        insp.goal = null
    }
    const here = Math.round(insp.x)
    const work = workAt(g, insp, here)
    if (work === PLAYER) return reachPlayer(g, insp)
    if (work !== null) {
        const r = g.riders.find((r) => r.id === work)
        if (!r) return
        r.claimed = true
        insp.target = work
        insp.busy = CHECK * pace(g) + r.slow
        return
    }
    const back = insp.dir === 1 ? -1 : 1
    if (nextWork(g, insp, insp.dir) === null && nextWork(g, insp, back) !== null) insp.dir = back
    if (nextWork(g, insp, insp.dir) !== null) insp.goal = here + insp.dir
}

// The active inspector closest to the player.
function nearest(g: Game) {
    let best: Inspector | null = null
    for (const i of g.crew) {
        if (!i.aboard || !i.active) continue
        if (!best || Math.abs(i.x - g.player.slot) < Math.abs(best.x - g.player.slot)) best = i
    }
    return best
}

const STALLS = [
    'You warn the man with the shopping bags. He starts digging for his card.',
    'You point a tourist at the vests. He asks them the way to Suomenlinna.',
    'You tell a grandma it is a check. She empties her whole handbag.',
    'You whisper "kontrolli" to a student. His phone dies mid-check.',
]

function hide(g: Game) {
    const insp = nearest(g)
    const from = g.player.slot
    const away = insp ? Math.sign(from - insp.x) || -insp.dir : 1
    // On the bus, slot 0 is the driver's seat.
    const first = g.mode === 'bus' ? 1 : 0
    g.player.slot = Math.max(first, Math.min(SLOTS - 1, from + away))
    // Hiding only draws attention when they find you (see reachPlayer).
    g.player.hidden = true
    const cover = g.riders.some((r) => r.slot === g.player.slot)
    const where = g.player.slot === from ? 'End of the car.' : 'You slip down the car.'
    g.caption = `${where} ${cover ? 'You crouch behind a coat.' : 'You slump low and stare at the floor.'}`
}

function stall(g: Game) {
    const insp = nearest(g)
    if (!insp) return
    g.stalled = true
    if (insp.busy > 0) insp.busy += STALL
    else {
        const r = g.riders.find((r) => !r.checked && r.slot === Math.round(insp.x) + insp.dir)
        if (r) r.slow = STALL
        else insp.busy = STALL
    }
    g.caption = pick(g, STALLS)
}

function sleep(g: Game) {
    g.player.asleep = true
    g.player.hidden = false
    g.caption = 'You fall asleep standing up.'
}

// Back to the ride or the way out, let off by whoever was checking.
function letGo(g: Game, caption?: string) {
    const insp = g.crew.find((i) => i.id === g.checker)
    if (insp) insp.passed = true
    g.player.cleared = true
    g.player.hidden = false
    g.bubble = null
    g.phase = g.checkFrom === 'exit' ? 'exit' : 'ride'
    g.t = g.rideT
    if (caption) g.caption = caption
}

// Instead of a ticket: the kebab, or after the bar, the whole story. A
// close-up plays out, then it works or it does not.
function excuse(g: Game, kind: 'kebab' | 'story' | 'ink') {
    const driver = g.checkFrom === 'driver'
    if (kind === 'ink') return showInk(g, driver)
    // A kebab with clean slices of meat goes further than one of onion.
    const odds = kind === 'kebab' ? (driver ? 0.75 : 0.5) + (g.slices - 1.5) * 0.1 : 0.4
    const pass = g.rand() < odds + luck(g)
    g.verdict = pass ? 'pass' : 'fail'
    g.bubble = null
    if (kind === 'kebab') {
        g.kebab = false
        g.lostKebab = 'kept'
    }
    const shot: Shot =
        kind === 'kebab'
            ? { id: 'bribe', dur: 2.8, caption: 'You hold out the kebab.' }
            : { id: 'ramble', dur: 3, caption: 'You explain. From the beginning.' }
    cut(g, [shot], (g) => {
        g.cues.push(pass ? 'ok' : 'fail')
        const kebab = kind === 'kebab'
        if (pass) g.flags.push(kebab ? 'bribe' : 'story')
        if (driver) {
            if (pass) return backToDoors(g, true, kebab ? 'The driver takes the kebab and waves you in.' : 'The driver sighs and waves you in.')
            g.heat = Math.min(3, g.heat + 1)
            return backToDoors(g, false, kebab ? 'The driver keeps the kebab. And points at the door.' : 'The driver points at the door.')
        }
        if (pass) return letGo(g, kebab ? 'They take the kebab and walk on.' : 'They lose the thread and walk on.')
        g.caughtWith = kind
        g.note = kind === 'kebab' ? 'They kept the kebab.' : 'The story did not help.'
        finish(g, 'fined')
    })
}

// Instead of a ticket, the fresh tattoo. Everyone in Kallio knows Lin, and a
// clean piece of hers starts a conversation that outlasts the check.
function showInk(g: Game, driver: boolean) {
    const clean = g.flags.includes('inked')
    const pass = g.rand() < (clean ? 0.6 : 0.25) + luck(g)
    g.verdict = pass ? 'pass' : 'fail'
    g.bubble = null
    g.flags.push('inkshown')
    cut(g, [{ id: 'showink', dur: 3, caption: 'You roll up your sleeve instead.' }], (g) => {
        g.cues.push(pass ? 'ok' : 'fail')
        if (pass) {
            combo(g, 'inkpass')
            g.flags.push('inkpass')
            const told = clean ? '"Lin did that? She did my shoulder." Ten minutes about Lin.' : '"Oh no. Who did that to you?" Pity works too.'
            if (driver) return backToDoors(g, true, `${told} The driver waves you in.`)
            return letGo(g, `${told} They forget what they stopped you for.`)
        }
        if (driver) {
            g.heat = Math.min(3, g.heat + 1)
            return backToDoors(g, false, '"Nice. Not a ticket." The driver points at the door.')
        }
        g.caughtWith = 'ink'
        g.note = 'The tattoo did not count as a ticket.'
        finish(g, 'fined')
    })
}

function skip(g: Game) {
    if (g.phase === 'splash') enter(g, 'title', TITLE_CAPTION)
    else if (g.phase === 'intro') {
        g.t = CHOOSE
        g.caption = `Balance 0,00 €. ${askWay(g)}`
    } else if (g.phase === 'platform') g.t = PLATFORM_WAIT
    else if (g.phase === 'ride') g.t = g.segment
    else if (g.phase === 'cut') endCut(g)
}

// ——— Side games ———————————————————————————————————————————————————————

function nextZone(g: Game, jam: Jam) {
    const w = ZONES[jam.round]
    const a = 0.1 + g.rand() * (0.8 - w)
    jam.zone = [a, a + w]
    jam.speed = SPEEDS[jam.round] * (0.85 + g.rand() * 0.35)
    jam.dodged = false
}

const QUIRK_HINTS: Record<Jam['quirk'], string> = {
    steady: 'Hit it when the light is in the green. Three times.',
    drift: 'Hit it in the green. The green will not sit still.',
    shy: 'Hit it in the green. The green seems shy.',
    jumpy: 'Hit it in the green. The light has a mind of its own.',
}

// The machine's bad habits, once a frame.
function machineQuirk(g: Game, jam: Jam, dt: number) {
    const w = jam.zone[1] - jam.zone[0]
    if (jam.quirk === 'drift') {
        let a = jam.zone[0] + jam.zoneDir * 0.18 * dt
        if (a < 0.04 || a + w > 0.96) {
            jam.zoneDir = jam.zoneDir === 1 ? -1 : 1
            a = Math.max(0.04, Math.min(0.96 - w, a))
        }
        jam.zone = [a, a + w]
    } else if (jam.quirk === 'jumpy' && g.rand() < dt * 0.9) {
        jam.dir = jam.dir === 1 ? -1 : 1
    } else if (jam.quirk === 'shy' && !jam.dodged && Math.abs(jam.pos - (jam.zone[0] + w / 2)) < 0.06) {
        // Once a round the green runs off as the light comes near.
        if (g.rand() < 0.6) {
            const a = 0.1 + g.rand() * (0.8 - w)
            jam.zone = [a, a + w]
            g.caption = say(['The green runs off.', 'It saw you coming.', 'The green moves. Rude.'])
        }
        jam.dodged = true
    }
}

function hitMachine(g: Game) {
    const jam = g.jam
    if (!jam) return
    if (jam.stage === 'menu') {
        jam.stage = 'play'
        nextZone(g, jam)
        g.caption = QUIRK_HINTS[jam.quirk]
        return
    }
    jam.hitAt = g.time
    g.cues.push('thump')
    if (jam.pos < jam.zone[0] || jam.pos > jam.zone[1]) {
        // Sometimes it only sulks.
        if (g.rand() < 0.5) {
            g.cues.push('fail')
            return doneMachine(g, 'sulk', say(['It plays a little tune and goes dark. Nothing.', 'The screen says KIITOS and nothing else happens.']))
        }
        g.heat = Math.min(3, g.heat + 1)
        g.cues.push('alarm')
        return doneMachine(g, 'fail', say(['Alarm. Everyone on the platform looks at you.', 'Alarm. A guard somewhere puts down a coffee.', 'Beep beep beep. Very loud. Very Finnish silence after.']))
    }
    jam.round += 1
    if (jam.round < ZONES.length) {
        nextZone(g, jam)
        g.caption = jam.round === 1 ? say(['Something moved. Again.', 'A clunk inside. Again.', 'The screen flickers. Again.']) : say(['Nearly. Once more.', 'It whirs. One more.', 'Almost. Hit it like you mean it.'])
        return
    }
    g.ticket = true
    g.ticketFrom = 'glitch'
    g.flags.push('jammed')
    g.cues.push('print')
    // What else falls out of it is anyone's guess.
    const extra = g.rand()
    if (extra < 0.25) {
        g.cash += 0.4
        g.cues.push('coin')
        return doneMachine(g, 'win', 'A smudged ticket, and the last person\'s change: 0,40 €.')
    }
    doneMachine(
        g,
        'win',
        extra < 0.45
            ? 'A smudged ticket, and a receipt from 2009 for good measure.'
            : say(['It coughs up a ticket. The ink is smudged, but it is a ticket.', 'A ticket, warm and smudged. It worked.'])
    )
}

function payMachine(g: Game) {
    g.cash -= PRICE
    g.paid += PRICE
    g.ticket = true
    g.ticketFrom = 'cash'
    g.cues.push('print')
    doneMachine(g, 'paid', `You pay ${euro(PRICE)} in coins. A ticket slides out.`)
}

function doneMachine(g: Game, result: Jam['result'], caption: string) {
    if (!g.jam) return
    g.jam.stage = 'done'
    g.jam.result = result
    g.jam.hitAt = g.time
    g.caption = caption
}

// Back to the platform. The train you were waiting for has gone.
function leaveMachine(g: Game) {
    g.machines.push(g.at)
    g.jam = null
    g.clock += MACHINE_MIN
    toPlatform(g, `Next ${line(g).vehicle}.`)
}

function startBusk(g: Game) {
    const notes: Note[] = []
    for (let t = 1.4; t < BUSK - 0.8; t += 0.45 + g.rand() * 0.35) notes.push({ t, lane: Math.floor(g.rand() * 3), hit: null })
    g.busk = { notes, earned: 0, said: '', saidAt: -9 }
    const how = g.drunk ? 'Loud.' : 'Low, mid, high, on the line.'
    enter(g, 'busk', `You open the case and play the pocket synth. ${how}`)
}

function strum(g: Game, lane: number) {
    const busk = g.busk
    if (!busk) return
    const n = busk.notes.find((n) => n.lane === lane && !n.hit && Math.abs(n.t - g.t) < 0.25)
    busk.saidAt = g.time
    if (!n) {
        busk.said = 'Miss'
        g.cues.push('thud')
        return
    }
    const great = Math.abs(n.t - g.t) < 0.1
    n.hit = great ? 'great' : 'ok'
    // Two shots in, you play louder and people pay more.
    busk.earned += (great ? GREAT : GOOD) * (g.drunk ? 1.5 : 1)
    busk.said = great ? 'Great' : 'Ok'
    g.cues.push(`note${lane}` as Cue)
}

export function act(g: Game, id: ActionId) {
    const aim = g.aim
    g.aim = null
    if (!actions(g).some((a) => a.id === id && !a.disabled)) return
    switch (id) {
        case 'start':
            return begin(g, 'night')
        case 'easy':
        case 'daily':
        case 'rush':
        case 'long':
        case 'home':
            return begin(g, id)
        case 'again':
            return begin(g, g.kind)
        case 'board':
            // Back to the departure board, on the row you last took.
            Object.assign(g, { clock: NIGHT.start, rush: false, easy: false, long: false, home: false, heat: 0, tip: '' })
            g.menu = KINDS.indexOf(g.kind)
            return enter(g, 'title', TITLE_CAPTION)
        case 'buy':
            return enter(g, 'buy', 'The app wants you to log in again.')
        case 'next':
            return skip(g)
        case 'metro':
        case 'tram':
        case 'bus':
        case 'bike':
            return choose(g, id)
        case 'walk':
            g.note = `Walked from ${stopsOf(g)[g.at].name}.`
            g.clock += (g.long ? WALK_LONG : WALK_MIN)[g.at]
            return finish(g, arrival(g))
        case 'jump':
            return press(g, g.aboard ? g.player.slot : 5)
        case 'front':
            return press(g, 1)
        case 'hide':
            return hide(g)
        case 'stall':
            return stall(g)
        case 'show': {
            const insp = g.crew.find((i) => i.id === g.checker)
            if (g.ticket) {
                g.verdict = 'pass'
                return enter(g, 'ticket', 'You hold up your ticket. A real one.')
            }
            const fail =
                (g.checkFrom === 'driver' ? 0.25 + 0.1 * g.heat : 0.4 + 0.12 * g.heat + (insp?.plain ? 0.15 : 0)) -
                luck(g)
            g.verdict = g.rand() < fail ? 'fail' : 'pass'
            return enter(g, 'ticket', 'You hold up a screenshot of an old ticket.')
        }
        case 'machine':
            g.jam = {
                stage: 'menu',
                quirk: pick(g, ['steady', 'drift', 'shy', 'jumpy'] as const),
                screen: say(['Out of order', 'Epäkunnossa', 'Ur funktion', 'Error 0x2F', 'Updating 3%', 'Insert card']),
                zoneDir: 1,
                dodged: false,
                round: 0,
                pos: 0,
                dir: 1,
                zone: [0, 0],
                speed: 0,
                result: null,
                hitAt: 0,
            }
            return enter(
                g,
                'machine',
                say([
                    'The ticket machine. Out of order, the screen says. Maybe not.',
                    'A ticket machine with a sticker on it: EI TOIMI. Doesn\'t work. We will see.',
                    'The machine hums. Someone has kicked it before you.',
                ])
            )
        case 'hit':
            return hitMachine(g)
        case 'pay':
            return payMachine(g)
        case 'leave':
            // The kiosk has a way out too.
            if (g.phase === 'kurvi') return kurviInput(g, id)
            return doneMachine(g, 'left', 'You leave it alone.')
        case 'busk':
            return startBusk(g)
        case 'lane0':
        case 'lane1':
        case 'lane2':
            return strum(g, Number(id[4]))
        case 'giveup':
            return finish(g, 'fined')
        case 'stepoff':
            return backToDoors(g, false, 'You step back off.')
        case 'hop':
        case 'ring':
        case 'brake':
        case 'throttle':
            return pedal(g, id)
        case 'kebab':
        case 'bar':
            return visit(g, id)
        case 'bribe':
            return excuse(g, 'kebab')
        case 'ramble':
            return excuse(g, 'story')
        case 'showink':
            return excuse(g, 'ink')
        case 'sleep':
            return sleep(g)
        case 'pizza':
            return visit(g, 'pizza')
        case 'kiosk':
        case 'pesula':
        case 'sauna':
        case 'tattoo':
            return visit(g, id)
        case 'wave':
            g.waved = true
            g.closeAt = Math.min(g.closeAt, Math.max(g.t + CHIME, BOARD + BOARD_WALK + 0.5))
            g.caption = say([`You let this ${line(g).vehicle} go.`, `Not this one. You stand back from the ${line(g).vehicle}.`])
            return
        case 'stay':
            if (g.phase !== 'doors') return
            if (!g.aboard) {
                // On the platform at the last stop: let the doors go and walk.
                if (g.at !== lastStop(g)) return
                g.closeAt = Math.min(g.closeAt, g.t)
                g.caption = say(['You head for the way out.', 'This is you. Up and out.'])
                return
            }
            if (g.player.queued !== null) {
                g.player.queued = null
                g.caption = say(['You step back from the door.', 'Changed your mind. You stay on.'])
                return
            }
            g.caption = say(['You stay put.', 'You stay on. The doors can do what they like.'])
            // Nothing to wait for: the doors close once everyone is through them.
            g.closeAt = Math.min(g.closeAt, Math.max(g.t + CHIME, BOARD + BOARD_WALK + 0.5))
            return
        case 'ink0':
        case 'ink1':
        case 'ink2':
        case 'breathe':
            return kurviInput(g, id)
        case 'loyly':
        case 'sweat':
            return kurviInput(g, id)
        case 'phone':
            g.phoneUp = !g.phoneUp
            g.phoneAt = g.time
            return
        case 'rabbit': {
            // A close-up: you crouch, it stares, it thumps, and then the real rat.
            const t = g.t
            // The rabbit in the close-up is the one from the pavement, so not behind it too.
            g.rabbitAt = g.time - 10
            return cut(g, [{ id: 'rabbit', dur: 3.6, caption: 'You crouch. Slowly. "Hei, rotta."' }], (g) => {
                enter(g, 'intro', say(['Not a rat. A rabbit. Kallio has hundreds. The rat was the other one.', 'The rabbit thumps and leaves. The rat does not even stop.']))
                g.t = Math.max(t, CHOOSE + 0.5)
            })
        }
        case 'panL':
        case 'panR': {
            // You walk round the corner: off one street, onto the other.
            const to = id === 'panL' ? 0 : CAM_MAX
            if (g.cornerAt >= 0 || to === g.cam) return
            g.camTo = to
            g.cornerAt = g.time
            if (g.phoneUp) {
                g.phoneUp = false
                g.phoneAt = g.time
            }
            return
        }
        case 'wash0':
        case 'wash1':
        case 'wash2':
        case 'wash3':
        case 'wash4':
        case 'wash5':
        case 'kticket':
        case 'scratch':
        case 'scr0':
        case 'scr1':
        case 'scr2':
        case 'scr3':
        case 'scr4':
        case 'scr5':
        case 'pita0':
        case 'pita1':
        case 'pita2':
        case 'pull':
        case 'yes':
        case 'no':
        case 'pour0':
        case 'pour1':
        case 'pour2':
            return kurviInput(g, id)
        case 'scooter':
            return choose(g, 'scooter')
        case 'talk': {
            const r = g.riders.find((r) => r.id === aim) ?? talkers(g)[0]
            if (r) talkTo(g, r)
            return
        }
        case 'left':
        case 'right':
            return walk(g, aim ?? g.player.slot + (id === 'left' ? -1 : 1))
        case 'pickup': {
            const item = lostOf(g)
            if (!item) return
            g.found = true
            g.caption = `Kaveri's ${item.name}, hung up where its owner might see it. ${item.story} You take it along.`
            return
        }
        case 'help':
            if (g.quest.kind !== 'tourist') return
            g.clock += 1
            return enter(g, 'tourist', `A tourist with a paper map. "Sorry. Which stop for ${g.quest.place}?"`)
        case 'ans0':
        case 'ans1':
        case 'ans2': {
            if (g.quest.kind !== 'tourist') return
            const said = g.quest.options[Number(id[3])]
            g.helped = said === g.quest.right ? 'right' : 'wrong'
            if (g.helped === 'right') {
                g.cash += 1
                g.flags.push('guide')
                return toPlatform(g, `"${said}. Kiitos!" They press a euro into your hand.`)
            }
            return toPlatform(g, `"${said}. Kiitos!" They walk off. It was ${g.quest.right}.`)
        }
    }
}

export function actions(g: Game): Action[] {
    switch (g.phase) {
        case 'splash':
            return [{ id: 'next', label: 'Skip' }]
        case 'title':
            return [
                { id: 'start', label: 'Start' },
                { id: 'easy', label: 'Easy' },
                { id: 'daily', label: 'Daily' },
                { id: 'rush', label: 'Rush hour' },
                { id: 'long', label: 'Long way' },
                { id: 'home', label: 'Way home' },
            ]
        case 'intro': {
            if (g.t < CHOOSE) return [{ id: 'next', label: 'Skip' }]
            // At three in the morning only the night bus runs, and Kurvi is behind you.
            const ways: Action[] = g.home
                ? [{ id: 'bus', label: 'Night bus' }]
                : [
                      { id: 'metro', label: 'Metro' },
                      { id: 'tram', label: 'Tram' },
                      { id: 'bus', label: 'Bus' },
                  ]
            ways.push({ id: 'bike', label: 'Bike' })
            if (g.code) ways.push({ id: 'scooter', label: 'Scooter' })
            if (!g.ticket) ways.push({ id: 'buy', label: 'Buy ticket' })
            const pocket: Action = { id: 'phone', label: g.phoneUp ? 'Pocket the phone' : 'Phone' }
            if (g.home) return [...ways, pocket]
            ways.push(pocket)
            // The places take letters, so the ways keep the numbers, and
            // each says what it costs on the clock.
            for (const [id, label, key] of [
                ['kebab', 'Kebab', 'k'],
                ['pizza', 'Pizza', 'p'],
                ['bar', 'Bar', 'b'],
                ['kiosk', 'Kiosk', 'o'],
                ['pesula', 'Laundromat', 'l'],
                ['sauna', 'Sauna', 's'],
                ['tattoo', 'Tattoo', 't'],
            ] as const)
                if (!g.went.includes(id)) ways.push({ id, label, key, note: `${KURVI_MIN[id]} min` })
            // The rabbit on Hämeentie, for the picture only, like the arrows.
            if (g.rabbitAt < 0 && g.cam === CAM_MAX && g.cornerAt < 0) ways.push({ id: 'rabbit', label: 'Rabbit' })
            // Panning is for the picture and the arrow keys, not a button.
            if (g.cornerAt < 0 && g.cam > 0) ways.push({ id: 'panL', label: '<' })
            if (g.cornerAt < 0 && g.cam < CAM_MAX) ways.push({ id: 'panR', label: '>' })
            return ways
        }
        case 'platform': {
            const list: Action[] = [
                { id: 'next', label: 'Wait for it' },
                { id: 'walk', label: 'Walk instead' },
            ]
            if (!g.busked.includes(g.at)) list.push({ id: 'busk', label: 'Busk' })
            if (!g.ticket && !g.machines.includes(g.at)) list.push({ id: 'machine', label: 'Ticket machine' })
            if (questHere(g)) {
                const item = lostOf(g)
                list.push(item ? { id: 'pickup', label: item.short[0].toUpperCase() + item.short.slice(1) } : { id: 'help', label: 'Tourist' })
            }
            return list
        }
        case 'kurvi': {
            const k = g.kurvi
            if (!k) return []
            if (k.place === 'kiosk' && k.stage === 'menu')
                return [
                    { id: 'kticket', label: `Ticket ${euro(PRICE)}`, disabled: g.ticket },
                    { id: 'scratch', label: `Scratch card ${euro(SCRATCH)}` },
                    { id: 'leave', label: 'Leave' },
                ]
            if (k.place === 'kiosk' && k.stage === 'play')
                return k.cells.flatMap((c, i) => (c.shown ? [] : [{ id: `scr${i}` as ActionId, label: `Scratch ${i + 1}` }]))
            if (k.place === 'tattoo' && k.stage === 'menu')
                return [...FLASH.map((f, i) => ({ id: `ink${i}` as ActionId, label: f.name })), { id: 'leave', label: 'Leave' }]
            if (k.place === 'tattoo' && k.stage === 'play') return [{ id: 'breathe', label: 'Breathe' }]
            if (k.place === 'sauna' && k.stage === 'play')
                return [
                    { id: 'loyly', label: 'Löyly' },
                    { id: 'sweat', label: 'Step out' },
                ]
            if (k.place === 'pesula' && k.stage === 'play')
                return k.washes.flatMap((w, i) => (w.open ? [] : [{ id: `wash${i}` as ActionId, label: `Drum ${i + 1}` }]))
            if (k.place === 'pizza' && k.stage === 'oven') return [{ id: 'pull', label: 'Pull it out' }]
            if (k.stage !== 'play') return []
            if (k.place === 'kebab')
                return [
                    { id: 'pita0', label: 'Left' },
                    { id: 'pita1', label: 'Middle' },
                    { id: 'pita2', label: 'Right' },
                ]
            if (k.place === 'pizza')
                return [
                    { id: 'yes', label: 'On it' },
                    { id: 'no', label: 'Not that' },
                ]
            return k.drinks.map((d, i) => ({ id: `pour${i}` as ActionId, label: d.name }))
        }
        case 'tourist':
            return g.quest.kind === 'tourist' ? g.quest.options.map((o, i) => ({ id: `ans${i}` as ActionId, label: o })) : []
        case 'machine': {
            const jam = g.jam
            if (!jam || jam.stage === 'done') return []
            if (jam.stage === 'play') return [{ id: 'hit', label: 'Hit' }]
            return [
                { id: 'hit', label: 'Hit it' },
                { id: 'pay', label: `Pay ${euro(PRICE)}`, disabled: g.cash < PRICE },
                { id: 'leave', label: 'Leave' },
            ]
        }
        case 'busk':
            if (g.t > BUSK) return []
            return [
                { id: 'lane0', label: 'Low' },
                { id: 'lane1', label: 'Mid' },
                { id: 'lane2', label: 'High' },
            ]
        case 'doors': {
            // At a stop along the way, the first choice (space) is to stay on, so a
            // stray key press does not put you on the platform. It also takes back
            // a jump you queued.
            const midway = g.aboard && g.at !== lastStop(g) && !g.player.asleep
            const stay: Action = { id: 'stay', label: 'Stay on' }
            if (g.player.queued !== null) return [...(midway ? [stay] : []), { id: 'jump', label: 'Ready', disabled: true }]
            if (g.player.asleep) return [{ id: 'jump', label: 'Asleep', disabled: true }]
            const disabled = !canJump(g)
            if (g.aboard) return midway ? [stay, { id: 'jump', label: 'Jump out', disabled }] : [{ id: 'jump', label: 'Get off', disabled }]
            // Off at the last stop, the first choice is the way out, not back in.
            if (g.at === lastStop(g) && g.everAboard)
                return [
                    { id: 'stay', label: 'Way out' },
                    { id: 'jump', label: 'Back in', disabled },
                ]
            // What the chat says about this one may be reason enough to wait for the next.
            const wave: Action[] =
                g.waved || g.spotted || disabled ? [] : [{ id: 'wave', label: 'Let it go', note: `${line(g).waitMin} min` }]
            if (g.mode === 'bus') {
                return [
                    { id: 'front', label: 'Front door', disabled },
                    { id: 'jump', label: 'Middle door', disabled },
                    ...wave,
                ]
            }
            return [{ id: 'jump', label: 'Jump in', disabled }, ...wave]
        }
        case 'ride':
            // Nobody checking: walk the car, talk to people. Skipping is a choice.
            if (!g.sweep || g.player.cleared || g.ticket)
                return [
                    { id: 'talk', label: 'Talk', disabled: !talkers(g).length },
                    { id: 'left', label: 'Left', disabled: g.player.slot <= firstSlot(g) },
                    { id: 'right', label: 'Right', disabled: g.player.slot >= SLOTS - 1 },
                    { id: 'next', label: 'Skip' },
                ]
            if (g.player.asleep) return [{ id: 'sleep', label: 'Asleep', disabled: true }]
            return [
                { id: 'hide', label: g.player.hidden ? 'Hiding' : 'Hide', disabled: g.player.hidden },
                { id: 'stall', label: 'Stall', disabled: g.stalled },
                // Two shots in, you could just sleep through it.
                ...(g.drunk ? [{ id: 'sleep', label: 'Sleep' } as const] : []),
            ]
        case 'check': {
            const disabled = g.t < LOCK
            if (g.ticket) return [{ id: 'show', label: 'Show ticket', disabled }]
            const driver = g.checkFrom === 'driver'
            const list: Action[] = [{ id: 'show', label: 'Show ticket', disabled }]
            if (g.kebab) list.push({ id: 'bribe', label: 'Offer kebab', disabled })
            if (g.drunk) list.push({ id: 'ramble', label: 'Explain', disabled })
            if (g.lastInk && !g.flags.includes('inkshown')) list.push({ id: 'showink', label: 'Show tattoo', disabled })
            list.push(driver ? { id: 'stepoff', label: 'Step off', disabled } : { id: 'giveup', label: 'Give up', disabled })
            return list
        }
        case 'bike': {
            if (!g.scooter)
                return [
                    { id: 'hop', label: 'Hop' },
                    { id: 'ring', label: 'Bell' },
                    { id: 'brake', label: 'Brake' },
                ]
            const flat = !g.bike || g.bike.battery <= 0 || g.at === parkLeg(g)
            return [
                { id: 'hop', label: 'Swerve' },
                { id: 'ring', label: 'Bell' },
                { id: 'brake', label: 'Brake' },
                { id: 'throttle', label: 'Throttle', disabled: flat },
            ]
        }
        case 'cut':
            return [{ id: 'next', label: 'Skip', disabled: g.cut?.n === 0 && g.t < 0.4 }]
        case 'outro':
            return [
                { id: 'again', label: 'Ride again', disabled: g.t < 2.4 },
                { id: 'board', label: 'Other runs', disabled: g.t < 2.4 },
            ]
        default:
            return []
    }
}

export function step(g: Game, dt: number) {
    const before = g.t
    g.t += dt
    g.time += dt
    const at = (s: number) => before < s && g.t >= s
    if (g.bubble && g.time > g.bubble.until) g.bubble = null

    switch (g.phase) {
        case 'splash':
            if (g.t > SPLASH) skip(g)
            return
        case 'intro': {
            if (at(CHOOSE)) g.caption = `Balance 0,00 €. ${askWay(g)}`
            // Off the screen at the corner, then onto the other street.
            if (g.cornerAt >= 0) {
                const e = g.time - g.cornerAt
                if (e >= CORNER_OUT) g.cam = g.camTo
                if (e >= CORNER_OUT + CORNER_IN) g.cornerAt = -1
            }
            return
        }
        case 'cut': {
            const c = g.cut
            if (!c || g.t < c.shots[c.n].dur) return
            // Once the gull has flown off with it, the kebab is gone for good.
            if (c.shots[c.n].id === 'gull') {
                g.kebab = false
                g.lostKebab = 'gull'
            }
            c.n += 1
            if (c.n < c.shots.length) return toShot(g)
            return endCut(g)
        }
        case 'bike': {
            const bike = g.bike
            if (!bike) return
            // Waiting at a light or picking yourself up takes time too.
            if (bike.hold > 0) {
                g.clock += dt * BIKE_RATE
                bike.hold -= dt
                return
            }
            const ds = dt * bikeSpeed(g, bike)
            g.clock += dt * BIKE_RATE * (g.scooter ? SCOOTER * SCOOTER_SPEED : 1)
            bike.s += ds
            if (g.scooter && bike.battery > 0) {
                bike.battery = Math.max(0, bike.battery - ds * DRAIN)
                if (bike.battery <= 0) {
                    g.cues.push('fail')
                    g.caption = say(['Battery 0%. You kick it along like it is 2005.', 'The scooter dies. You kick. It is very heavy.'])
                }
            }
            for (const o of bike.obstacles) if (!o.done && bike.s >= o.d) hit(g, bike, o)
            if (bike.s < bike.legs[g.at]) return
            g.at += 1
            if (g.at === lastStop(g)) return bikeEnd(g)
            g.caption =
                g.scooter && g.at === parkLeg(g) && bike.battery > 0
                    ? 'Kaisaniemi. Slow zone: the app holds you at 15 km/h.'
                    : ((g.home ? HOME_NOTES : BIKE_NOTES)[stopsOf(g)[g.at].name] ?? '')
            return
        }
        case 'buy':
            if (at(1.2)) g.caption = 'Strong authentication. Your bank, then back.'
            if (g.t > BUYING) {
                g.ticket = true
                g.ticketFrom = 'app'
                g.paid += PRICE
                g.clock += 2
                g.cues.push('ok')
                // Back to the choice, with the phone still up.
                g.phase = 'intro'
                g.t = CHOOSE + 0.5
                g.phoneUp = true
                g.caption = `Ticket bought, ${euro(PRICE)}. ${askWay(g)}`
            }
            return
        case 'platform':
            if (g.t >= PLATFORM_WAIT)
                toDoors(g, say([`The ${line(g).vehicle} pulls in.`, `Here comes the ${line(g).vehicle}.`, `Brakes squeal. The ${line(g).vehicle}.`, `The ${line(g).vehicle}, on time. Of course.`]))
            return
        case 'kurvi': {
            const k = g.kurvi
            if (!k) return
            if (k.stage === 'show' && g.t > k.round.length * POUR_SHOW + 0.6) {
                k.stage = 'play'
                g.caption = 'Now pour it. Same order.'
            }
            if (k.stage === 'play' && k.place === 'kebab') catchSlices(g, k)
            if (k.stage === 'play' && k.place === 'sauna') sweatOut(g, k, dt)
            if (k.stage === 'play' && k.place === 'tattoo') inkStep(g, k, dt)
            // Too slow on a topping counts as leaving it off.
            if (k.stage === 'play' && k.place === 'pizza' && g.time - k.shownAt > toppingTime(g)) {
                kurviInput(g, 'no')
                if (g.kurvi?.stage === 'play' || g.kurvi?.stage === 'oven') g.caption = `Too slow. ${g.caption}`
            }
            if (k.stage === 'oven') {
                k.bake += dt / BAKE_TIME
                if (k.bake > 1.05) pullPizza(g, k)
            }
            if (k.stage === 'done' && g.time - k.doneAt > 1.4) leaveKurvi(g)
            return
        }
        case 'machine': {
            const jam = g.jam
            if (!jam) return
            if (jam.stage === 'play') {
                jam.pos += jam.dir * jam.speed * dt
                if (jam.pos > 1 || jam.pos < 0) {
                    jam.dir = jam.dir === 1 ? -1 : 1
                    jam.pos = Math.max(0, Math.min(1, jam.pos))
                }
                machineQuirk(g, jam, dt)
            }
            if (jam.stage === 'done' && g.time - jam.hitAt > 1.6) leaveMachine(g)
            return
        }
        case 'busk': {
            const busk = g.busk
            if (!busk) return
            for (const n of busk.notes) if (!n.hit && g.t > n.t + 0.25) n.hit = 'miss'
            if (at(BUSK)) {
                g.cues.push('ok')
                g.caption = `You made ${euro(busk.earned)}.`
            }
            if (g.t > BUSK + 1.6) {
                g.cash += busk.earned
                if (busk.earned > 0) g.flags.push('busked')
                g.busked.push(g.at)
                g.busk = null
                g.clock += BUSK_MIN
                toPlatform(g, `${euro(g.cash)} in your pocket. Next ${line(g).vehicle}.`)
            }
            return
        }
        case 'doors': {
            if (at(0.05)) g.cues.push(g.mode === 'tram' ? 'bell' : 'rumble')
            if (at(ARRIVE)) g.cues.push('hiss')
            if (at(g.closeAt + SHUT)) g.cues.push('rumble')
            if (at(OPEN)) {
                const leaving = g.crew.filter((i) => i.leaving)
                if (leaving.length) {
                    g.crew = g.crew.filter((i) => !i.leaving)
                    g.caption = 'The vests get off here.'
                    // They walk off with everyone else, through the nearest door.
                    for (const i of leaving) {
                        const door = DOORS.reduce((a, b) => (Math.abs(b - i.x) < Math.abs(a - i.x) ? b : a))
                        g.crowd.push({ look: i.look, door, dx: 0, off: true, delay: 0.1, vest: true })
                    }
                }
            }
            // Vests waiting at the last stop stay there to check people leaving.
            const boarding = g.t >= BOARD + BOARD_WALK && !g.spotted && g.at !== lastStop(g) ? waiting(g) : []
            if (boarding.length) {
                for (const i of boarding) {
                    i.aboard = true
                    i.x = i.door
                }
                // A new team checks everyone again, you included.
                for (const r of g.riders) Object.assign(r, { checked: false, claimed: false, slow: 0 })
                g.player.cleared = false
            }
            if (!g.chimed && g.t >= g.closeAt - CHIME) {
                g.chimed = true
                g.cues.push('chime')
                g.caption = say(['Doors closing.', 'Ovet sulkeutuvat. Doors closing.', 'Ding dong. Doors closing.'])
                for (const i of g.crew) {
                    if (i.plain && i.aboard && !i.active && g.rand() < 0.6) i.cue = g.time + 1.4
                }
            }
            if (g.player.queued !== null && doorOpen(g) > 0.3) {
                jump(g, g.player.queued)
                g.player.queued = null
            }
            if (g.player.jumping) {
                g.player.jump += dt / JUMP
                if (g.player.jump >= 1) land(g)
                if (g.phase !== 'doors') return
            }
            if (g.t > g.closeAt + SHUT + DEPART) depart(g)
            return
        }
        case 'ride': {
            const dur = g.segment
            g.clock = g.rideFrom + line(g).rideMin * Math.min(1, g.t / dur)
            g.player.x += Math.sign(g.player.slot - g.player.x) * Math.min(Math.abs(g.player.slot - g.player.x), dt * 4)
            const there = g.player.x === g.player.slot
            if (there && g.coin === g.player.slot) {
                g.coin = null
                g.cash += 0.5
                g.cues.push('coin')
                g.caption = say(['50 cents on the floor. Nobody saw. Yours now.', 'A coin under a seat. Finders keepers.', 'Fifty cents, sticky. Still money.'])
            }
            const friend = there && g.riders.find((r) => r.id === g.goTalk)
            if (friend) talk(g, friend)
            if (g.sweep && g.t > SETTLE) {
                for (const i of g.crew) {
                    if (i.aboard && i.active) updateInspector(g, i, dt)
                    if (g.phase !== 'ride') return
                }
            }
            chatter(g)
            if (g.t >= dur) arrive(g)
            return
        }
        case 'ticket': {
            const driver = g.checkFrom === 'driver'
            if (at(1.7)) g.cues.push('beep')
            if (at(2.3)) {
                const pass = g.verdict === 'pass'
                g.cues.push(pass ? 'ok' : 'fail')
                if (pass && !g.ticket) g.flags.push(driver ? 'driver' : 'talker')
                if (g.ticket) g.caption = say(['"Thanks."', '"Kiitos."', 'A beep, a nod.'])
                else if (driver) g.caption = pass ? say(['"Okay."', '"Fine. Go."']) : say(['"Nice try."', '"No."'])
                else g.caption = pass ? say(['"Thanks." It worked.', 'A nod. They move on. It worked.']) : say(['"This is a screenshot."', '"The clock on this is not moving."'])
            }
            if (g.t <= 4) return
            if (driver) {
                if (g.verdict === 'pass') return backToDoors(g, true, 'The driver waves you in.')
                g.heat = Math.min(3, g.heat + 1)
                return backToDoors(g, false, 'The driver points at the door. Off.')
            }
            if (g.verdict === 'fail') return finish(g, 'fake')
            return letGo(g)
        }
        case 'exit': {
            const crew = waiting(g)
            if (at(1.3) && crew.length) {
                // People getting off with you are cover.
                const cover = g.crowd.filter((e) => e.off && !e.vest).length
                if (g.rand() < 0.55 - 0.15 * g.heat + 0.1 * cover + luck(g)) {
                    g.flags.push('crowd')
                    g.caption = 'In the crowd. Past them.'
                }
                else return startCheck(g, crew[0])
            }
            if (g.t > 2.8) {
                if (g.at === lastStop(g)) {
                    g.clock += 1
                    return finish(g, arrival(g))
                }
                g.clock += 2
                g.crew = []
                const back =
                    g.mode === 'metro'
                        ? 'Up one escalator, down the other. Next train.'
                        : `Round the block and back to the stop. Next ${line(g).vehicle}.`
                toPlatform(g, back)
            }
            return
        }
    }
}

/** True when two screens show the same text and buttons. */
export function sameUi(a: Ui, b: Ui) {
    for (const k of Object.keys(a) as (keyof Ui)[]) {
        if (k !== 'actions' && a[k] !== b[k]) return false
    }
    return (
        a.actions.length === b.actions.length &&
        a.actions.every((x, i) => {
            const y = b.actions[i]
            return x.id === y.id && x.label === y.label && x.disabled === y.disabled
        })
    )
}

/**
 * The key for each action, in order: space for the first, then 2 to 9 for
 * the ones without a letter of their own. Past nine, none: click it.
 */
export function keysOf(list: Action[]): (string | null)[] {
    let n = 0
    return list.map((a) => {
        if (a.key) return a.key
        n += 1
        return n === 1 ? 'space' : n <= 9 ? String(n) : null
    })
}

/** The phone's battery on the way home: 4% at the start, dead at meet plus grace. */
const phoneLeft = (g: Game) => Math.max(0, Math.ceil((4 * (g.meet + GRACE - g.clock)) / (g.meet + GRACE - g.start)))

export function uiOf(g: Game): Ui {
    const stops = stopsOf(g)
    const riding =
        g.phase === 'ride' ||
        g.phase === 'bike' ||
        shotOf(g) === 'badge' ||
        shotOf(g) === 'pass' ||
        ((g.phase === 'check' || g.phase === 'ticket') && g.checkFrom === 'ride')
    const choosing = g.phase === 'title' || g.phase === 'intro' || g.phase === 'buy'
    const left = Math.ceil(g.segment - g.t)
    const outcome = { made: 'on time', late: 'late', fined: 'fined', fake: 'busted' }
    const share =
        g.phase === 'outro' && g.ending
            ? `No ticket${g.daily ? ` daily ${g.daily}` : g.easy ? ' easy' : g.home ? ' home' : ''}: ${g.scooter ? 'scooter' : g.mode} to ${stops[lastStop(g)].name}, ` +
              `${outcome[g.ending]} at ${clockText(g.clock)}, paid ${euro(g.paid)}`
            : ''
    return {
        phase: g.phase,
        caption: g.caption,
        tip: g.tip,
        // On the way home the phone is the clock that matters: what is left in it.
        clock: g.home && g.phase !== 'title' ? `${clockText(g.clock)} · ${phoneLeft(g)}%` : clockText(g.clock),
        where: choosing ? stops[0].name : riding ? `> ${stops[g.at + 1]?.name ?? ''}` : stops[Math.min(g.at, lastStop(g))].name,
        heat: g.heat,
        countdown: g.phase === 'ride' && g.sweep ? `${Math.max(0, left)} s` : '',
        close:
            g.phase === 'ride' &&
            g.sweep &&
            !g.player.cleared &&
            g.crew.some((i) => i.aboard && i.active && !i.passed && Math.abs(i.x - g.player.x) <= 2),
        share,
        cash: g.cash > 0 ? euro(g.cash) : '',
        actions: actions(g).filter((a) => a.id !== 'panL' && a.id !== 'panR' && a.id !== 'rabbit'),
    }
}
