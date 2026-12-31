'use client'

import { useEffect, useRef } from 'react'
import { adlPress } from './adl-press'

// The ADL monogram at the top left of every page, the same as on the four,
// H2H and REINS sites: the drawing (adl-mark.ts) is made on the server and
// passed in, and four quick presses open it in 3D (adl-press.ts, adl-egg.ts).
export function AdlEggMark({ svg }: { svg: string }) {
    const ref = useRef<HTMLSpanElement>(null)
    useEffect(() => {
        if (!ref.current) return
        // The page's own cursor is drawn under the overlay, so the system cursor
        // comes back while it is open.
        const html = document.documentElement
        let cursor = false
        return adlPress(ref.current, {
            lock: () => {
                cursor = html.classList.contains('has-cursor')
                html.classList.remove('has-cursor')
            },
            unlock: () => {
                if (cursor) html.classList.add('has-cursor')
            },
        })
    }, [])
    return <span ref={ref} className="adl" role="button" tabIndex={0} aria-label="ADL monogram" dangerouslySetInnerHTML={{ __html: svg }} />
}
