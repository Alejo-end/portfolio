import type { ReactNode } from 'react'

// A project being reworked shows as a redacted file: its title, kind and
// year stay, everything else is a solid bar. The bars hold no text, so the
// old description is never in the page.

/** Line widths of a redacted paragraph, in percent, last line short. */
const PARAGRAPH = [100, 94, 98, 88, 96, 62]

/** Solid ink bars in place of lines of text. */
export function RedactedLines({ widths = PARAGRAPH, className = '' }: { widths?: number[]; className?: string }) {
    return (
        <span role="img" aria-label="Redacted text" className={`block space-y-[0.55em] ${className}`}>
            {widths.map((w, i) => (
                <span key={i} className="block h-[0.85em] bg-foreground" style={{ width: `${w}%` }} />
            ))}
        </span>
    )
}

/** The small tag beside a redacted title, in the kind tag's style but inverted. */
export function RedactedTag({ className = '' }: { className?: string }) {
    return <span className={`bg-foreground px-1 font-mono text-xs leading-tight text-background ${className}`}>redacted</span>
}

/** Stands in for a redacted project's cover: a filed page with its lines blacked out. */
export function RedactedCover() {
    return (
        <span role="img" aria-label="Redacted" className="relative grid aspect-[4/3] place-items-center bg-secondary">
            <span className="w-[72%] space-y-[3.5%]">
                <span className="block font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">file · in revision</span>
                {[38, 100, 92, 97, 70, 0, 100, 84, 56].map((w, i) =>
                    w === 0 ? <span key={i} className="block h-3" /> : <span key={i} className="block h-3 bg-foreground sm:h-3.5" style={{ width: `${w}%` }} />
                )}
            </span>
            <span className="absolute bottom-[12%] right-[8%] rotate-[-8deg] bg-secondary border-2 border-foreground px-2 py-0.5 font-pixel text-lg uppercase tracking-[0.12em] text-foreground">
                redacted
            </span>
        </span>
    )
}

/** Spec lines with both sides blacked out, as label and value widths in rem. */
const SPECS: [number, number][] = [
    [4, 9],
    [3.5, 12],
    [3, 7],
    [4.5, 14],
    [5, 10],
]

/**
 * A redacted project's page header, laid out like SpecSheet: tags and meta,
 * the title, then blacked out text beside blacked out spec lines.
 */
export function RedactedSheet({ title, tag, meta }: { title: string; tag: ReactNode; meta: string[] }) {
    return (
        <div className="space-y-6">
            <header className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                    {tag}
                    <RedactedTag />
                    <span className="label">{meta.join(' · ')}</span>
                </div>
                <h1 className="display text-5xl leading-[0.95] md:text-7xl">{title}</h1>
            </header>

            <div className="grid gap-6 border-t border-foreground pt-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
                <div className="max-w-xl space-y-6">
                    <RedactedLines className="text-lg" />
                    <p className="label">This project is being reworked.</p>
                </div>
                <div aria-hidden className="space-y-2.5 text-[13px]">
                    {SPECS.map(([label, value], i) => (
                        <div key={i} className="flex items-center gap-2">
                            <span className="h-[0.85em] shrink-0 bg-muted-foreground/50" style={{ width: `${label}rem` }} />
                            <span className="hidden min-w-4 flex-1 border-b-2 border-dotted border-muted-foreground/40 sm:block" />
                            <span className="h-[0.85em] max-w-[60%] bg-foreground" style={{ width: `${value}rem` }} />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
