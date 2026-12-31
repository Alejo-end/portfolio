// The ADL monogram, the maker's mark on the bottom plate of H2H (variant 7
// of scripts/monogram.py in the H2H design folder), drawn inline so its lines
// stay sharp at any size: the stroke keeps one width however small it is.
// The 3D monogram (adl-egg.ts) is built from the same points. The round parts
// are worked out here rather than listed, which keeps the script that every
// page loads small; the points come out the same, to three decimals.
const f = (n: number) => n.toFixed(3)
// 24 steps around a circle from angle a to b in degrees, 0 at the top, clockwise
const arc = (cx: number, cy: number, r: number, a: number, b: number) =>
    Array.from({ length: 25 }, (_, i) => {
        const t = ((a + ((b - a) * i) / 24) * Math.PI) / 180
        return `${f(cx + r * Math.sin(t))},${f(cy - r * Math.cos(t))}`
    })

export const ADL_LINES = [
    // A
    '0.250,1.570 0.670,0.570 1.090,1.570 0.250,1.570',
    // D: the stem, then the bowl
    '0.810,0.950 0.810,1.950',
    ['0.810,0.950 1.060,0.950', ...arc(1.06, 1.45, 0.5, 0, 180), '0.810,1.950'].join(' '),
    // L
    '1.370,0.270 1.370,1.270 1.970,1.270',
    // the frame, a square with round corners
    [...arc(1.92, 0.3, 0.3, 0, 90), ...arc(1.92, 1.92, 0.3, 90, 180), ...arc(0.3, 1.92, 0.3, 180, 270), ...arc(0.3, 0.3, 0.3, 270, 360), '1.920,0.000'].join(' '),
]

// Decorative when something around it already carries the name.
export function AdlMark({ className = '', stroke = 1.5, decorative = false }: { className?: string; stroke?: number; decorative?: boolean }) {
    const a11y = decorative ? { 'aria-hidden': true, focusable: false } : { role: 'img', 'aria-label': 'ADL monogram' }
    return (
        <svg viewBox="-0.090 -0.090 2.400 2.400" className={className} {...a11y} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
            {ADL_LINES.map((points) => (
                <polyline key={points} points={points} strokeWidth={stroke} vectorEffect="non-scaling-stroke" />
            ))}
        </svg>
    )
}
