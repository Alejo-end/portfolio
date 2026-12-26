'use client'

import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { H, W, render } from './art'
import { act, actions, createGame, doorsLeft, euro, keysOf, sameUi, splash, step, uiOf, type ActionId, type Game, type Ui } from './game'
import { highlight, spotAt, spots } from './hotspots'
import { play, unlock } from './sound'
import { Stage, usePixelWidth } from './Stage'
import { ACHIEVEMENTS, getServerStats, getStats, recordRun, subscribeStats } from './stats'

// On small screens the picture runs edge to edge, with room under it for the
// text box and the choices, in px.
const PHONE = { inset: 0, chrome: 380 }

// The caption types itself out, the way text boxes do in pixel games. A tap
// on the box shows the rest at once.
function Typed({ text }: { text: string }) {
    const [shown, setShown] = useState({ text, n: 0 })
    const n = shown.text === text ? shown.n : 0
    useEffect(() => {
        if (n >= text.length) return
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const id = window.setTimeout(() => setShown({ text, n: still ? text.length : n + 2 }), still ? 0 : 16)
        return () => window.clearTimeout(id)
    }, [text, n])
    return (
        <p onClick={() => setShown({ text, n: text.length })}>
            <span aria-hidden>{text.slice(0, n)}</span>
            <span aria-hidden className="invisible">
                {text.slice(n)}
            </span>
            <span className="sr-only">{text}</span>
        </p>
    )
}

// The disclaimer shows once per browser, the first time the game opens.
const SEEN = 'no-ticket-splash'

// The halo's own size: small on purpose, the blur does the rest.
const HALO_W = 32
const HALO_H = 18

// On a touch screen nothing hovers, so when new things to tap turn up in the
// picture, their corners blink for this long, in seconds.
const HINT = 1.6

// The stops on the way that cost minutes. Their buttons come after the ways to go.
const DETOURS = new Set<ActionId>(['kebab', 'pizza', 'bar', 'kiosk', 'pesula', 'sauna', 'tattoo'])

// The one action on offer, if there is exactly one, for a click anywhere.
const single = (g: Game): ActionId | null => {
    const open = actions(g).filter((a) => !a.disabled)
    return open.length === 1 ? open[0].id : null
}

// The game screen: the canvas, a caption line, and the buttons for
// whatever can be done right now.
export function NoTicket({ top }: { top?: React.ReactNode }) {
    const canvas = useRef<HTMLCanvasElement>(null)
    const [initial] = useState(createGame)
    const game = useRef(initial)
    const [ui, setUi] = useState<Ui>(() => uiOf(initial))
    const [muted, setMuted] = useState(false)
    const mutedRef = useRef(false)
    const stats = useSyncExternalStore(subscribeStats, getStats, getServerStats)
    // Achievements the last run unlocked, and whether its result was just copied.
    const [fresh, setFresh] = useState<string[]>([])
    const [copied, setCopied] = useState(false)
    // The canvas is shown at whole device pixels per game pixel, so every pixel is square and the same size.
    const box = useRef<HTMLDivElement>(null)
    const width = usePixelWidth(box, 270, PHONE)
    // What the pointer is over in the picture, in canvas pixels.
    const pointer = useRef<{ x: number; y: number } | null>(null)
    // A tiny copy of the picture, blurred big behind it: the screen's light
    // spilling onto the black around it, in the colours of the scene.
    const halo = useRef<HTMLCanvasElement>(null)
    // The bar on the door button that runs out as the doors close.
    const hurry = useRef<HTMLSpanElement>(null)

    useEffect(() => {
        const ctx = canvas.current?.getContext('2d')
        if (!ctx) return
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        try {
            if (!localStorage.getItem(SEEN)) {
                splash(game.current)
                localStorage.setItem(SEEN, '1')
            }
        } catch {}
        // In development the game is on the window, to set up a scene by hand.
        if (process.env.NODE_ENV !== 'production') Object.assign(window, { noTicket: { game, act } })
        let last = performance.now()
        let frame = 0
        let ticks = 0
        // Unknown until the first frame: the disclaimer may have taken the
        // title's place since the screen was first drawn.
        let shown: Ui | null = null
        // Runs can end inside step() or inside a key press, so compare frame to frame.
        let seen = game.current.phase
        const touch = window.matchMedia('(pointer: coarse)').matches
        // Which tappable things this phase has already hinted at.
        let hinted = new Set<string>()
        let hintPhase = ''
        let hintAt = -HINT
        // Scrolled away to the notes, the night waits: no steps, no drawing.
        let inView = true
        const watch = new IntersectionObserver(([e]) => (inView = e.isIntersecting))
        if (canvas.current) watch.observe(canvas.current)
        const loop = (now: number) => {
            frame = requestAnimationFrame(loop)
            if (!inView) {
                last = now
                return
            }
            const g = game.current
            step(g, Math.min(0.1, (now - last) / 1000))
            last = now
            if (g.phase === 'outro' && seen !== 'outro') setFresh(recordRun(g))
            if (g.phase !== 'outro' && seen === 'outro') {
                setFresh([])
                setCopied(false)
            }
            seen = g.phase
            for (const cue of g.cues.splice(0)) if (!mutedRef.current) play(cue)
            render(ctx, g, still)
            // The halo follows the scene a few times a second; more would only cost.
            const glow = halo.current?.getContext('2d')
            if (glow && canvas.current && ticks++ % 8 === 0) glow.drawImage(canvas.current, 0, 0, HALO_W, HALO_H)
            const at = pointer.current
            const spot = at && spotAt(g, at.x, at.y)
            // The title menu marks its picked row itself.
            if (spot && g.phase !== 'title') highlight(ctx, spot, g.time)
            if (touch && g.phase !== 'title') {
                // Only something new to tap starts the hint: walking down the car
                // or talking to someone shuffles the spots without adding any.
                const place = `${g.phase}|${g.kurvi?.place ?? ''}|${g.kurvi?.stage ?? ''}`
                if (place !== hintPhase) {
                    hintPhase = place
                    hinted = new Set()
                }
                const all = spots(g)
                if (all.some((s) => !hinted.has(s.id))) {
                    for (const s of all) hinted.add(s.id)
                    hintAt = g.time
                }
                if (g.time - hintAt < HINT) for (const s of all) highlight(ctx, { ...s, label: '' }, g.time)
            }
            if (canvas.current) canvas.current.style.cursor = spot || single(g) ? 'pointer' : 'default'
            // Every frame, without a render: the doors wait for nobody.
            if (hurry.current) hurry.current.style.transform = `scaleX(${doorsLeft(g) ?? 0})`
            const next = uiOf(g)
            if (!shown || !sameUi(next, shown)) {
                shown = next
                setUi(next)
            }
        }
        frame = requestAnimationFrame(loop)
        return () => {
            cancelAnimationFrame(frame)
            watch.disconnect()
        }
    }, [])

    // Audio may only start inside a tap or key press, so every input unlocks it.
    const press = (id: ActionId) => {
        unlock()
        act(game.current, id)
    }
    // Where on the canvas, in game pixels, a pointer event is.
    const gameXY = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const r = e.currentTarget.getBoundingClientRect()
        return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
    }
    // A click does what it lands on. Off the marked things, it does the one
    // thing on offer, if there is only one.
    const click = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const g = game.current
        const { x, y } = gameXY(e)
        const spot = spotAt(g, x, y)
        if (spot?.aim !== undefined) g.aim = spot.aim
        // On the street, a tap on nothing in particular pockets the phone.
        const pocket = !spot && g.phase === 'intro' && g.phoneUp && actions(g).some((a) => a.id === 'phone')
        // At a stop along the way, a tap on the train still gets you off: the
        // stay-on default is for stray key presses, not a deliberate tap.
        const off = g.phase === 'doors' && g.aboard && actions(g).some((a) => a.id === 'jump' && !a.disabled)
        const id = spot?.id ?? (pocket ? 'phone' : off ? 'jump' : single(g))
        if (id) press(id)
    }

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
            // Keys typed into the snake, a field or a focused link or button are theirs.
            const target = e.target instanceof Element ? e.target : null
            if (target?.closest('[role="application"], input, textarea, select')) return
            const g = game.current
            const list = uiOf(g).actions
            if (g.phase === 'title' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
                e.preventDefault()
                g.menu = (g.menu + (e.key === 'ArrowUp' ? -1 : 1) + list.length) % list.length
                return
            }
            // Left and right walk the camera along Kurvi.
            if (g.phase === 'intro' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
                e.preventDefault()
                act(g, e.key === 'ArrowLeft' ? 'panL' : 'panR')
                return
            }
            if (e.key === ' ' || e.key === 'Enter') {
                if (target?.closest('a, button')) return
                e.preventDefault()
                unlock()
                const pick = g.phase === 'title' ? list[g.menu] : list[0]
                if (pick) act(g, pick.id)
            }
            // Numbers for the ways, letters for the places that have one.
            const keys = keysOf(list)
            const typed = e.key.toLowerCase()
            const i = typed === '1' ? keys.indexOf('space') : keys.indexOf(typed)
            if (i >= 0 && typed !== ' ') {
                unlock()
                act(g, list[i].id)
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    // The key shown on each choice, and which choice is the way through the doors.
    const keys = keysOf(ui.actions)
    const doorButton = ui.actions[0]?.id === 'stay' ? 1 : 0

    return (
        <>
            <Stage label="No ticket, a metro game" top={top}>
                <div ref={box} className="w-full">
                    <div className="mx-auto max-w-full space-y-3 font-pixel max-sm:!w-full sm:space-y-4" style={{ width: width ?? 1024 }}>
                        {/* The status line, big enough to read at a glance. */}
                        <div className="flex items-center justify-between gap-3 text-[13px] uppercase max-sm:px-3 sm:text-[15px]">
                            <span className="tabular-nums">
                                {ui.clock}
                                {ui.cash && <span className="text-[#f2d25e]"> {ui.cash}</span>}
                            </span>
                            <span className="flex min-w-0 gap-2 text-[#f2d25e]">
                                <span className="truncate">{ui.where}</span>
                                {/* Seconds to the next stop while they check: up here, so the box below keeps its size. */}
                                {/* Red, and on the beat, once they are two seats off. */}
                                {ui.countdown && (
                                    <span className={`shrink-0 tabular-nums ${ui.close ? 'animate-pulse text-[#ff6a5a] motion-reduce:animate-none' : ''}`}>
                                        {ui.countdown}
                                    </span>
                                )}
                            </span>
                            <span aria-label={`Attention ${ui.heat} of 3`} className="flex shrink-0 items-center gap-1.5">
                                {[0, 1, 2].map((i) => (
                                    <span key={i} className={`inline-block h-3 w-3 ${i < ui.heat ? 'bg-[#cf3a2f]' : 'border-2 border-white/25'}`} />
                                ))}
                            </span>
                        </div>
                        <div className="relative mx-auto max-w-full" style={{ width: width ?? '100%' }}>
                            <canvas
                                ref={halo}
                                width={HALO_W}
                                height={HALO_H}
                                aria-hidden
                                className="pointer-events-none absolute -inset-[6%] h-[112%] w-[112%] opacity-50 blur-[56px] saturate-150 motion-reduce:opacity-40 sm:-inset-[8%] sm:h-[116%] sm:w-[116%]"
                            />
                            <canvas
                                ref={canvas}
                                width={W}
                                height={H}
                                onPointerDown={click}
                                onPointerMove={(e) => {
                                    pointer.current = gameXY(e)
                                    // On the title, pointing at a row picks it.
                                    const g = game.current
                                    const spot = g.phase === 'title' && spotAt(g, pointer.current.x, pointer.current.y)
                                    if (spot) g.menu = actions(g).findIndex((a) => a.id === spot.id)
                                }}
                                onPointerLeave={() => (pointer.current = null)}
                                className="relative block aspect-video w-full select-none bg-black [image-rendering:pixelated] sm:outline sm:outline-1 sm:outline-white/10"
                                style={{ touchAction: 'manipulation' }}
                                role="img"
                                aria-label={ui.caption || 'No ticket'}
                            />
                        </div>
                        {/* The text box: a double white border, the way RPG dialogue boxes are drawn. */}
                        <div
                            className="min-h-[8.5rem] space-y-2 border-2 border-white bg-black px-4 py-3 text-[14px] leading-relaxed shadow-[inset_0_0_0_2px_#000,inset_0_0_0_4px_rgba(255,255,255,0.35)] max-sm:mx-3 sm:min-h-[6rem] sm:text-[16px]"
                            aria-live="polite"
                        >
                            <Typed text={ui.caption} />
                            {ui.tip && (
                                // Keyed by the message, so each new tip fades in and catches the eye.
                                <p key={ui.tip} className="text-[#9fd4ff] duration-700 animate-in fade-in motion-reduce:animate-none">
                                    <span className="uppercase">kontrollit hki:</span> {ui.tip}
                                </p>
                            )}
                            {ui.phase === 'outro' && fresh.length > 0 && (
                                <p className="text-[#f2d25e]">New: {fresh.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name).join(', ')}.</p>
                            )}
                            {(ui.phase === 'title' || ui.phase === 'outro') && stats.runs > 0 && (
                                <p className="text-muted-foreground">
                                    {stats.runs} {stats.runs === 1 ? 'run' : 'runs'}
                                    {stats.early !== null &&
                                        ` · best ${stats.early > 0 ? `${stats.early} min early` : stats.early === 0 ? 'on the minute' : `${-stats.early} min late`} by ${stats.bestMode}`}
                                    {` · fines paid ${euro(stats.fines)}`}
                                </p>
                            )}
                        </div>
                        {/* The choices: the first one wide on a phone, under your thumb. */}
                        <div className="grid grid-cols-2 gap-2 max-sm:px-3 sm:flex sm:flex-wrap sm:items-center">
                            {ui.actions.map((a, i) => (
                                <Fragment key={a.id}>
                                    {/* The ways to go come first; the places after them are detours. */}
                                    {ui.phase === 'intro' && DETOURS.has(a.id) && !(i > 0 && DETOURS.has(ui.actions[i - 1].id)) && (
                                        <p className="col-span-2 pt-2 text-[12px] uppercase text-muted-foreground sm:basis-full sm:text-[13px]">
                                            or stop on the way. It costs minutes
                                        </p>
                                    )}
                                    <button
                                        type="button"
                                        disabled={a.disabled}
                                        onClick={() => press(a.id)}
                                        className={
                                            // The disclaimer and, on bigger screens, the title menu are drawn in the
                                            // picture; the buttons stay for screen readers. On a phone the menu rows
                                            // are too small to tap, so the buttons show. Nothing else on a hidden
                                            // button, or its size and position win over sr-only.
                                            ui.phase === 'splash'
                                                ? 'sr-only'
                                                : `relative flex h-12 items-center justify-between gap-3 border-2 px-4 text-[13px] uppercase transition-colors enabled:active:opacity-70 disabled:opacity-40 sm:min-w-[7rem] sm:gap-4 sm:text-[14px] ${
                                                      ui.phase === 'title' ? 'sm:sr-only' : ''
                                                  } ${
                                                      i === 0
                                                          ? 'col-span-2 border-foreground bg-foreground text-background [@media(hover:hover)]:enabled:hover:opacity-85'
                                                          : 'border-white/30 [@media(hover:hover)]:enabled:hover:border-foreground [@media(hover:hover)]:enabled:hover:bg-white/10'
                                                  }`
                                        }
                                    >
                                        <span className="truncate">
                                            {a.label}
                                            {a.note && <span className="ml-2 text-[11px] text-muted-foreground">{a.note}</span>}
                                        </span>
                                        {keys[i] && (
                                            <kbd
                                                className={`border px-1 text-[10px] leading-4 [@media(pointer:coarse)]:hidden ${
                                                    i === 0 ? 'border-black/20 text-black/55' : 'border-white/15 text-muted-foreground'
                                                }`}
                                            >
                                                {keys[i]}
                                            </kbd>
                                        )}
                                        {/* The doors' countdown goes on the way through them, not on Stay on. */}
                                        {i === doorButton && ui.phase === 'doors' && (
                                            <span
                                                ref={hurry}
                                                aria-hidden
                                                className="absolute inset-x-0 bottom-0 h-1.5 origin-left scale-x-0 bg-[#cf3a2f]"
                                            />
                                        )}
                                    </button>
                                </Fragment>
                            ))}
                            {ui.share && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        navigator.clipboard?.writeText(ui.share).then(
                                            () => setCopied(true),
                                            () => {}
                                        )
                                    }}
                                    className="flex h-12 items-center justify-center border-2 border-white/30 px-4 text-[13px] uppercase transition-colors [@media(hover:hover)]:hover:border-foreground [@media(hover:hover)]:hover:bg-white/10 sm:text-[14px]"
                                >
                                    {copied ? 'Copied' : 'Copy result'}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    mutedRef.current = !muted
                                    setMuted(!muted)
                                }}
                                aria-pressed={muted}
                                className="h-12 px-2 text-[11px] uppercase text-muted-foreground [@media(hover:hover)]:hover:text-foreground sm:ml-auto"
                            >
                                {muted ? 'sound off' : 'sound on'}
                            </button>
                        </div>
                    </div>
                </div>
            </Stage>
            <section aria-labelledby="achievements" className="mx-auto max-w-4xl space-y-3 px-4 pt-10 font-[family-name:var(--font-geist-mono)]">
                <h2 id="achievements" className="label">
                    achievements {stats.achievements.length}/{ACHIEVEMENTS.length}
                </h2>
                <dl className="space-y-2.5 text-[13px]">
                    {ACHIEVEMENTS.map((a) => {
                        const done = stats.achievements.includes(a.id)
                        return (
                            <div
                                key={a.id}
                                className={`flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2 ${done ? '' : 'opacity-40'}`}
                            >
                                <dt className="shrink-0">
                                    {done ? '■' : '□'} {a.name}
                                </dt>
                                <span
                                    aria-hidden
                                    className="hidden min-w-4 flex-1 border-b-2 border-dotted border-muted-foreground/40 sm:block"
                                />
                                <dd className="text-muted-foreground sm:text-right">{a.text}</dd>
                            </div>
                        )
                    })}
                </dl>
            </section>
        </>
    )
}
