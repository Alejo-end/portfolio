import type { ReactNode } from 'react'
import type { CreditPart, Spec } from '@/app/types'
import { SpecList } from './SpecList'

interface SpecSheetProps {
    /** Colored tag before the meta line, e.g. the project kind. */
    tag?: ReactNode
    /** Meta segments, joined with a middle dot. */
    meta: string[]
    title: string
    subtitle?: string
    description: string
    specs?: Spec[]
    stack?: string[]
    stackLabel?: string
    /** h1 when the sheet is the page's main subject. */
    heading?: 'h1' | 'h2'
    /** Actions under the spec lines. */
    children?: ReactNode
}

// The header shared by project and experience pages: a heavy title, then the
// description and its "label ..... value" lines under a rule.
export function SpecSheet({
    tag,
    meta,
    title,
    subtitle,
    description,
    specs = [],
    stack,
    stackLabel = 'stack',
    heading: Heading = 'h2',
    children,
}: SpecSheetProps) {
    return (
        <div className="space-y-6">
            <header className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                    {tag}
                    <span className="label">{meta.join(' · ')}</span>
                </div>
                <Heading className="display text-5xl leading-[0.95] md:text-7xl">{title}</Heading>
                {subtitle && <p className="text-2xl font-semibold tracking-tight text-muted-foreground md:text-3xl">{subtitle}</p>}
            </header>

            <div className="grid gap-6 border-t border-foreground pt-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
                <div className="space-y-6">
                    <p className="max-w-xl text-lg leading-relaxed">{description}</p>
                    {children}
                </div>
                <SpecList specs={stack ? [...specs, { label: stackLabel, value: stack.join(' · ') }] : specs} />
            </div>
        </div>
    )
}

/** A numbered plate under a picture or video: "01 demo". */
export function Figure({
    index,
    caption,
    credits = [],
    children,
}: {
    index: number
    caption?: string
    /** Source lines under the caption, in the same small type. */
    credits?: CreditPart[][]
    children: ReactNode
}) {
    return (
        <figure className="space-y-2">
            {children}
            <figcaption className="label space-y-1">
                <span className="flex gap-2">
                    <span className="tabular-nums text-foreground">{String(index).padStart(2, '0')}</span>
                    {caption && <span>{caption}</span>}
                </span>
                {credits.map((line, i) => (
                    <span key={i} className="block">
                        {line.map((part, j) => (
                            <span key={j}>
                                {j > 0 && (part.before ?? ' · ')}
                                {part.href ? (
                                    <a href={part.href} title={part.title} aria-label={part.title} target="_blank" rel="noopener noreferrer">
                                        {part.text}
                                    </a>
                                ) : (
                                    part.text
                                )}
                            </span>
                        ))}
                    </span>
                ))}
            </figcaption>
        </figure>
    )
}
