
export interface WorkExperience {
    company: string
    position: string
    duration: string
    description: string
    skills: string[]
    videoSrc?: string
    posterSrc?: string
    imageSrc?: string
    /** Product shots, shown before the main video or image. */
    gallery?: { src: string; alt: string; caption: string; width: number; height: number }[]
    githubUrl?: string
}

export interface CodeSnippet {
  filename: string;
  language?: string;
  code: string;
}

/** One piece of a credit line: plain text, or a link when href is set. */
export interface CreditPart {
  text: string;
  href?: string;
  /** Tooltip and accessible name of the link, when the text alone is too short to say where it goes. */
  title?: string;
  /** Text put before this part. Default " · ". */
  before?: string;
}

export interface ProjectVideo {
  src: string;
  poster?: string;
  /** The poster's pixel size, filled in by the page from lib/media, so the clip holds its place before the poster loads. */
  width?: number;
  height?: number;
  caption?: string;
  /** Lines under the caption, each made of parts joined with a middle dot. */
  credits?: CreditPart[][];
}

/** A sound to listen to on a project's page, with a player. */
export interface ProjectAudio {
  src: string;
  caption?: string;
  credits?: CreditPart[][];
}

/** One "label ..... value" line on a spec sheet. */
export interface Spec {
  label: string;
  value: string;
  /** Internal link for the value. */
  href?: string;
}

/** An earlier build shown on a project's page, with its own media folder. */
export interface Prototype {
  title: string;
  /** Media folder in public/media, as with a project alias. */
  alias: string;
  year: number;
  description: string;
  specs?: Spec[];
  materials?: string[];
  software?: string[];
  githubUrl?: string;
  liveUrl?: string;
}

export type ProjectKind = "hardware" | "sound" | "image" | "web";

export interface Project {
  /**
   * Listed with its title, kind and year only, for a project being reworked.
   * The rest stays in the data for later and is never sent to the page.
   */
  redacted?: boolean;
  title: string;
  alias: string;
  /** Picks the project's palette color and its filter tab on the index. */
  kind: ProjectKind;
  /** Hardware facts, shown as label and value lines under the description. */
  specs?: Spec[];
  /** An earlier build folded into this page, under the main gallery. */
  /** Earlier versions or side projects, each shown under the main gallery. */
  prototypes?: Prototype[];
  description: string;
  /** What the thing is made of: stock, parts, instruments. */
  materials?: string[];
  /** Programs, languages and libraries used to make it. */
  software?: string[];
  videoSrc?: string;
  /** Autoplaying loops shown between the title card and the gallery. */
  videos?: ProjectVideo[];
  /** 'end' moves the videos to the bottom of the page, after the gallery and the prototype. */
  videosAt?: "top" | "end";
  /**
   * A short silent loop for the home page strip, made for it: a few seconds,
   * under a megabyte, with a smaller copy for phones. When set, the strip shows
   * it first and leaves the longer videos to the project's page.
   */
  preview?: { src: string; small?: string; poster: string };
  /** Sounds, shown after the videos. Nothing loads until play is pressed. */
  audio?: ProjectAudio[];
  githubUrl?: string;
  liveUrl?: string;
  /** A file to download, such as a packaged device. */
  downloadUrl?: string;
  reactComponent?: React.ReactNode;
  codeSnippets?: CodeSnippet[];
  year: number;
  /** 'grid' keeps sequential UI screenshots in reading order; 'columns' (default) is masonry for mixed-ratio photos. */
  galleryLayout?: "grid" | "columns";
  /** The project's own tab icon on its page, from public/: an SVG, and a PNG for a phone's home screen. */
  icons?: { icon: string; apple?: string };
}