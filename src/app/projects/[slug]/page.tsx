import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { projects, getProjectByAlias, projectNo } from '@/data/projects'
import { getGallery, isImagePath, sizeOf } from '@/lib/media'
import { ProjectDetails } from '@/components/ProjectDetails'
import { Pager } from '@/components/koivu/Pager'
import { PageTop } from '@/components/koivu/Spines'
import { RedactedSheet } from '@/components/koivu/Redacted'
import { KindTag } from '@/components/koivu/kinds'

export function generateStaticParams() {
    return projects.map((p) => ({ slug: p.alias }))
}

export async function generateMetadata(
    { params }: PageProps<'/projects/[slug]'>
): Promise<Metadata> {
    const { slug } = await params
    const project = getProjectByAlias(slug)
    if (!project) return {}
    // Nothing of a redacted project's text or media, and the site's own card.
    if (project.redacted) {
        const description = `${project.title} is being reworked.`
        return {
            title: project.title,
            description,
            alternates: { canonical: `/projects/${slug}` },
            openGraph: { title: project.title, description, images: [{ url: '/opengraph-image' }] },
        }
    }
    const gallery = getGallery(slug)
    const image = gallery.find((b) => isImagePath(b.pathname))
    return {
        title: project.title,
        description: project.description,
        alternates: { canonical: `/projects/${slug}` },
        // A project with its own icon shows it in the tab; the others keep the site's.
        ...(project.icons && {
            icons: {
                icon: [{ url: project.icons.icon, type: 'image/svg+xml', sizes: 'any' }],
                ...(project.icons.apple && { apple: project.icons.apple }),
            },
        }),
        openGraph: {
            title: project.title,
            description: project.description,
            // Without a gallery image, the site card from app/opengraph-image.tsx.
            images: [{ url: image ? image.url : '/opengraph-image' }],
        },
    }
}

export default async function ProjectPage({ params }: PageProps<'/projects/[slug]'>) {
    const { slug } = await params
    const project = getProjectByAlias(slug)
    if (!project) notFound()
    const i = projects.indexOf(project)
    const prev = projects[(i - 1 + projects.length) % projects.length]
    const next = projects[(i + 1) % projects.length]
    const pager = (
        <Pager
            prev={{ href: `/projects/${prev.alias}`, title: prev.title }}
            index={{ href: '/projects', title: 'all projects' }}
            next={{ href: `/projects/${next.alias}`, title: next.title }}
        />
    )
    if (project.redacted) {
        return (
            <main className="page">
                <PageTop>
                    <div className="space-y-12">
                        <RedactedSheet title={project.title} tag={<KindTag kind={project.kind} />} meta={[projectNo(project), String(project.year)]} />
                        {pager}
                    </div>
                </PageTop>
            </main>
        )
    }
    const gallery = getGallery(slug)
    const prototypeGalleries = (project.prototypes ?? []).map((p) => getGallery(p.alias))
    const videos = project.videos?.map((video) => ({ ...video, ...sizeOf(video.poster) }))
    return (
        <main className="page">
            <PageTop>
                <div className="space-y-12">
                    <ProjectDetails project={{ ...project, videos }} no={projectNo(project)} gallery={gallery} prototypeGalleries={prototypeGalleries} />
                    {pager}
                </div>
            </PageTop>
        </main>
    )
}
