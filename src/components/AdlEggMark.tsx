'use client'

import { useRef, type KeyboardEvent } from 'react'
import { AdlMark } from './AdlMark'

// The ADL monogram at the top of every page. Four presses within two seconds
// open it in 3D. three.js and the scene load only then (adl-egg.ts).
export function AdlEggMark({ className = '' }: { className?: string }) {
    const presses = useRef<number[]>([])
    const open = useRef(false)

    const press = (el: HTMLElement) => {
        const now = performance.now()
        presses.current = presses.current.filter((t) => now - t < 2000)
        presses.current.push(now)
        if (presses.current.length < 4 || open.current) return
        presses.current = []
        open.current = true
        const closed = () => {
            open.current = false
        }
        import('./adl-egg')
            .then((m) => m.openEgg(el, closed) || closed())
            .catch(closed)
    }

    const onKeyDown = (e: KeyboardEvent<HTMLSpanElement>) => {
        if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return
        e.preventDefault()
        press(e.currentTarget)
    }

    return (
        <span
            role="button"
            tabIndex={0}
            aria-label="ADL monogram"
            onClick={(e) => press(e.currentTarget)}
            onKeyDown={onKeyDown}
            className={`adl block cursor-pointer touch-manipulation select-none text-foreground [-webkit-tap-highlight-color:transparent] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ${className}`}
        >
            <AdlMark decorative className="block h-full w-full" />
        </span>
    )
}
