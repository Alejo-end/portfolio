'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Picture } from '@/components/Picture'

export interface FeaturedItem {
    // Unique per row; also the row's anchor id when `id` is set.
    alias: string
    id?: string
    title: string
    href: string
    // The highlighted chip after the name (a project's kind, a job's role),
    // and the gray line under it (number and year, or the years).
    tag: string
    meta: string
    description: string
    // Under the overview: skills, materials, anything set as spec lines.
    aside?: ReactNode
    // A picture, or a clip's first frame with the clip itself in `video` (and
    // a smaller copy for phones in `small`), and its pixel size, which holds
    // its place in the strip before it loads.
    media: { src: string; video?: string; small?: string; width?: number; height?: number }[]
}

// The strip sets a picture's height (56vw, 34vw from sm, 20vw from lg up to
// 26rem), so its width on screen is that times its shape. Telling the browser
// lets it fetch a copy that is just large enough.
const stripSizes = (shape: number) =>
    `(min-width: 2080px) ${Math.round(416 * shape)}px, (min-width: 1024px) ${Math.round(20 * shape)}vw, (min-width: 640px) ${Math.round(34 * shape)}vw, ${Math.round(56 * shape)}vw`

// One project per row, the way a contact sheet reads: the name and its kind,
// a short overview in plain sentences, then its pictures in a strip as wide
// as the screen that scrolls sideways. Every picture keeps its own shape: the
// strip sets the height, the picture its width. Nothing is cropped.
export function Featured({ items }: { items: FeaturedItem[] }) {
    return (
        <div className="space-y-10">
            {items.map((item, i) => (
                <Row key={item.alias} item={item} lead={i === 0} />
            ))}
        </div>
    )
}

// How fast the strip drifts on its own, and at most under the pointer, in px/s.
const DRIFT = 28
const RUSH = 420

// A row wakes up under the pointer, or on a phone when it crosses the middle
// of the screen: its clips play and the strip drifts sideways on its own, to
// the end and back. There is no scrollbar: on a mouse, the pointer steers.
// Toward the right edge of the strip it runs forward faster, toward the left
// edge it runs back. On a phone, a swipe moves it, and it waits after that.
// The first row is near the top of its page, so its first pictures load at
// once; every other picture waits until the reader is close.
function Row({ item, lead }: { item: FeaturedItem; lead: boolean }) {
    const row = useRef<HTMLElement>(null)
    const strip = useRef<HTMLDivElement>(null)
    const [awake, setAwake] = useState(false)
    const held = useRef(false)
    // Where the pointer is across the strip, 0 to 1, or null when it is not over it.
    const steer = useRef<number | null>(null)

    useEffect(() => {
        const el = row.current
        if (!el || !window.matchMedia('(pointer: coarse)').matches) return
        const io = new IntersectionObserver(([entry]) => setAwake(entry.isIntersecting), { rootMargin: '-40% 0px -40% 0px' })
        io.observe(el)
        return () => io.disconnect()
    }, [])

    useEffect(() => {
        const el = strip.current
        if (!awake || !el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        held.current = false
        let last = performance.now()
        let frame = 0
        // Fractions of a pixel add up here, since scrollLeft rounds.
        let at = el.scrollLeft
        let way = 1
        const drift = (now: number) => {
            const end = el.scrollWidth - el.clientWidth
            const dt = (now - last) / 1000
            const p = steer.current
            if (p !== null && end > 0) {
                // The outer quarters of the strip steer: the further out, the faster.
                const push = p > 0.75 ? (p - 0.75) / 0.25 : p < 0.25 ? -(0.25 - p) / 0.25 : 0
                const speed = push ? push * RUSH : DRIFT * way
                at = Math.max(0, Math.min(end, at + dt * speed))
                el.scrollLeft = at
            } else if (!held.current && end > 0) {
                // On its own it goes to the end, then back, and again.
                if (at >= end) way = -1
                if (at <= 0) way = 1
                at = Math.max(0, Math.min(end, at + dt * DRIFT * way))
                el.scrollLeft = at
            } else at = el.scrollLeft
            last = now
            frame = requestAnimationFrame(drift)
        }
        frame = requestAnimationFrame(drift)
        return () => cancelAnimationFrame(frame)
    }, [awake])

    // With reduced motion the clips stay hidden and never load: the first frame
    // stands in. Safari can refuse a play() in the first seconds after load, as
    // the first row's on a phone, so a refused clip tries again each second.
    useEffect(() => {
        const videos = [...(strip.current?.querySelectorAll('video') ?? [])]
        if (!awake || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            videos.forEach((v) => v.pause())
            return
        }
        const retries: number[] = []
        const play = (v: HTMLVideoElement, tries: number) =>
            void v.play().catch(() => tries > 0 && retries.push(window.setTimeout(() => play(v, tries - 1), 1000)))
        videos.forEach((v) => play(v, 10))
        return () => retries.forEach(clearTimeout)
    }, [awake])

    return (
        <article
            ref={row}
            id={item.id}
            onMouseEnter={() => setAwake(true)}
            onMouseLeave={() => setAwake(false)}
            className="enter grid scroll-mt-8 gap-x-5 gap-y-3 border-t border-border pt-1.5 lg:grid-cols-12"
        >
            <header className="flex items-baseline gap-2 font-mono text-[11px] lg:col-span-2 lg:flex-col lg:gap-1.5">
                <span className="flex items-baseline gap-2">
                    <span
                        aria-hidden
                        className={`inline-block h-2 w-2 translate-y-px rounded-full border border-foreground transition-colors ${awake ? 'bg-foreground' : ''}`}
                    />
                    <Link href={item.href} className="plain font-sans text-sm font-semibold tracking-tight hover:underline">
                        {item.title}
                    </Link>
                </span>
                <span className="bg-secondary px-1">{item.tag}</span>
                <span className="ml-auto tabular-nums text-muted-foreground lg:ml-0">
                    {item.meta}
                </span>
            </header>
            <div className="lg:col-span-4">
                <p className="mb-2 font-mono text-[11px] text-muted-foreground">overview</p>
                <p className="max-w-prose text-sm leading-relaxed text-foreground/80">{item.description}</p>
                {item.aside && <div className="mt-4">{item.aside}</div>}
            </div>
            <div
                ref={strip}
                onPointerMove={(e) => {
                    if (e.pointerType !== 'mouse') return
                    const r = e.currentTarget.getBoundingClientRect()
                    steer.current = (e.clientX - r.left) / r.width
                }}
                onPointerLeave={() => (steer.current = null)}
                onWheel={() => (held.current = true)}
                onTouchStart={() => (held.current = true)}
                className="strip -mx-3 flex gap-1.5 overflow-x-auto px-3 sm:-mx-5 sm:px-5 lg:col-span-12"
            >
                {item.media.map((m, i) => (
                    <Link
                        key={m.src}
                        href={item.href}
                        aria-label={i === 0 ? item.title : undefined}
                        // Only the first picture is a link for keyboards and screen
                        // readers; the rest repeat it.
                        aria-hidden={i === 0 ? undefined : true}
                        tabIndex={i === 0 ? undefined : -1}
                        className="plain relative h-[56vw] shrink-0 bg-secondary sm:h-[34vw] lg:h-[20vw] lg:max-h-[26rem]"
                    >
                        <Picture
                            src={m.src}
                            alt=""
                            width={m.width ?? 0}
                            height={m.height ?? 0}
                            sizes={m.width && m.height ? stripSizes(m.width / m.height) : '(min-width: 1024px) 40vw, 90vw'}
                            // The very first picture is the largest thing on a phone's
                            // first screen, so its fetch starts from the page head.
                            {...(lead && i === 0 ? { preload: true } : { loading: lead && i < 3 ? 'eager' : 'lazy' })}
                            className="h-full w-auto"
                        />
                        {m.video && (
                            <>
                                {/* The first frame holds the shape; the clip plays over it. */}
                                <video
                                    muted
                                    loop
                                    playsInline
                                    preload="none"
                                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 motion-reduce:hidden ${awake ? 'opacity-100' : 'opacity-0'}`}
                                >
                                    {/* The browser takes the first source that fits: a phone the small copy. */}
                                    {m.small && <source src={m.small} media="(max-width: 639px)" type="video/mp4" />}
                                    <source src={m.video} type="video/mp4" />
                                </video>
                                <span className="absolute left-1.5 top-1.5 bg-background px-1 font-mono text-[10px] motion-reduce:hidden">{awake ? 'playing' : 'video'}</span>
                            </>
                        )}
                    </Link>
                ))}
            </div>
        </article>
    )
}
