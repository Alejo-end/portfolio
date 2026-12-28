import { Metadata } from "next";
import { projects, projectNo } from "@/data/projects";
import { workExperiences, shortYears } from "@/data/experience";
import { getGallery, isImagePath, sizeOf } from "@/lib/media";
import { hasSound } from "@/data/sound";
import { experienceId } from "@/components/ExperienceDetails";
import { HomeIndex, type IndexRow } from "@/components/koivu/HomeIndex";
import { Featured, type FeaturedItem } from "@/components/koivu/Featured";
import { projectRow } from "@/components/koivu/projectRow";

// The projects shown big on the home page, top first.
const FEATURED = ["four", "h2h", "stray", "reins", "weather"];

export const metadata: Metadata = {
    description:
        "Alejandro? is a software engineer and UX designer from Panama, based in Helsinki, who makes electronics and experimental music.",
};

export default function Home() {
    const rows: IndexRow[] = projects.map((project) => {
        // A redacted project sends only what stays readable.
        if (project.redacted) {
            const { alias, title, year, kind } = project;
            return { no: projectNo(project), alias, title, year, kind, description: "", redacted: true };
        }
        const gallery = getGallery(project.alias);
        const cover =
            project.videos?.[0]?.poster ??
            gallery.find((b) => isImagePath(b.pathname))?.url ??
            gallery.find((b) => b.poster)?.poster;
        return {
            no: projectNo(project),
            alias: project.alias,
            title: project.title,
            year: project.year,
            kind: project.kind,
            description: project.description,
            cover,
            coverSize: sizeOf(cover),
            sound: gallery.some((b) => hasSound(b.pathname)),
        };
    });

    // The showcase, in this order.
    const featured: FeaturedItem[] = [];
    for (const alias of FEATURED) {
        const project = projects.find((p) => p.alias === alias);
        if (!project || project.redacted) continue;
        const gallery = getGallery(project.alias);
        // A project's preview loop stands in for its longer clips here.
        const { preview } = project;
        const media = [
            ...(preview
                ? [{ src: preview.poster, video: preview.src, small: preview.small }]
                : (project.videos ?? []).flatMap((v) => (v.poster ? [{ src: v.poster, video: v.src }] : []))),
            ...gallery.flatMap((b) =>
                isImagePath(b.pathname) ? [{ src: b.url }] : !preview && b.poster ? [{ src: b.poster, video: b.url }] : []
            ),
        ]
            .slice(0, 10)
            .map((m) => ({ ...m, ...sizeOf(m.src) }));
        if (media.length === 0) continue;
        featured.push(projectRow({ ...project, no: projectNo(project) }, media));
    }

    const work = workExperiences.map((experience) => ({
        id: experienceId(experience),
        company: experience.company,
        position: experience.position,
        years: shortYears(experience.duration),
        description: experience.description,
    }));

    return (
        <main className="page pt-6 sm:pt-8">
            <HomeIndex rows={rows} work={work} featured={<Featured key="featured" items={featured} />} />
        </main>
    );
}
