import { Project } from "@/app/types"

export const projects: Project[] = [
  {
    title: "Afterhear",
    description:
      "A pocket field recorder that keeps the past. It is always listening and holds the last 25 seconds. A bird, a door, a tram bell: you hear it, then press KEEP, and the sound that already happened is saved. Left alone, it keeps a sound diary of the place. A new idea, Day in a minute, turns one day of that diary into one minute of sound. A soft white case, a ring of purple light round the key, no screen. In development: the board and the case are drawn and checked, and the first build is next.",
    software: ["KiCad", "FreeCAD", "Arduino", "three.js"],
    alias: "afterhear",
    preview: { src: "/videos/afterhear-preview.mp4", small: "/videos/afterhear-preview-small.mp4", poster: "/videos/afterhear-preview.jpg" },
    kind: "hardware",
    specs: [
      { label: "memory", value: "the last 25 seconds, in stereo" },
      { label: "takes", value: "one sound file each, ready to use" },
      { label: "light", value: "a purple ring round KEEP · no screen" },
      { label: "size", value: "80 × 80 × 27 mm · white nylon · strap slot · tripod thread" },
    ],
    videos: [
      {
        src: "/videos/afterhear-demo.mp4",
        poster: "/videos/afterhear-demo-poster.jpg",
        caption: "demo film, Kallio",
        credits: [
          [
            { text: "Map" },
            {
              text: "National Land Survey of Finland",
              href: "https://www.maanmittauslaitos.fi/en/maps-and-spatial-data/datasets-and-interfaces/product-descriptions/elevation-model-2-m",
            },
            { text: "CC BY 4.0", href: "https://creativecommons.org/licenses/by/4.0/" },
          ],
          [
            { text: "Birdsong" },
            { text: "Oona Räisänen", href: "https://commons.wikimedia.org/wiki/User:Mysid" },
            { text: "Wikimedia Commons, public domain" },
            { text: "1", href: "https://commons.wikimedia.org/wiki/File:Turdus_merula_2.ogg", title: "Blackbird recording", before: " (" },
            { text: "2", href: "https://commons.wikimedia.org/wiki/File:Passer_domesticus.ogg", title: "House sparrow recording", before: ", " },
            { text: "3", href: "https://commons.wikimedia.org/wiki/File:Corvus_cornix.ogg", title: "Hooded crow recording", before: ", " },
            { text: ")", before: "" },
          ],
          [{ text: "Images" }, { text: "rendered from the KiCad and FreeCAD models" }, { text: "code written with AI assistance" }],
        ],
      },
    ],
    audio: [
      {
        src: "/audio/afterhear-day-in-a-minute.mp3",
        caption: "day in a minute, a made up day",
        credits: [
          [
            { text: "Birdsong" },
            { text: "Oona Räisänen", href: "https://commons.wikimedia.org/wiki/User:Mysid" },
            { text: "Wikimedia Commons, public domain" },
          ],
          [{ text: "Wind, traffic, rain and crickets" }, { text: "generated" }, { text: "not a real recording" }],
        ],
      },
    ],
    liveUrl: "https://alejo-end.github.io/afterhear-site/",
    year: 2026,
  },
  {
    title: "Stray",
    description:
      "A spectral processor for a field recording, played from a MIDI keyboard. Play soft and the sound stays calm, play harder and it gets restless, then chaotic, moving around the room as it goes. Midterm for Programming in Max 1 at Sibelius Academy. The patch will be published soon.",
    software: ["Max 9", "Bitwig"],
    alias: "stray",
    preview: { src: "/videos/stray-preview.mp4", small: "/videos/stray-preview-small.mp4", poster: "/videos/stray-preview.jpg" },
    kind: "sound",
    galleryLayout: "grid",
    specs: [
      { label: "speakers", value: "6.1 ring · stereo fallback" },
      { label: "room", value: "Sound Lab 1, Marsio, Aalto" },
      { label: "control", value: "MIDI keyboard · nanoKONTROL2" },
      { label: "recording", value: "Jaakko Arola, Hadi Hrekes, Wilson Tanner Smith (Something Else), Kallio" },
      { label: "recorder", value: "Zoom H6" },
      { label: "edit", value: "Bitwig: normalize, trim" },
    ],
    year: 2026,
  },
  {
    title: "Reins",
    description:
      "Play the air over your guitar. A sensor in a printed pickguard reads how high your hand is over the body and turns it into MIDI, sent without a cable to a small box on the floor. The box plays it into your computer or your synths, and adds a second sensor, an expression pedal and two footswitches. I designed the boards, the case, the pickguard and the firmware. Now: the next box boards are being ordered, with new box firmware ready for them.",
    software: ["KiCad", "FreeCAD", "Arduino", "Python", "three.js"],
    alias: "reins",
    preview: { src: "/videos/reins-preview.mp4", small: "/videos/reins-preview-small.mp4", poster: "/videos/reins-preview.jpg" },
    kind: "hardware",
    specs: [
      { label: "guitar", value: "hand sensor · ring of light · small screen · knob · battery" },
      { label: "box", value: "second hand sensor · USB and DIN MIDI · pedal · two footswitches" },
      { label: "link", value: "wireless, no cable to the guitar" },
      { label: "build", value: "printed pickguard and case, takes a full step" },
    ],
    videos: [{ src: "/videos/reins-guitar.mp4", poster: "/videos/reins-guitar-poster.jpg", caption: "guitar side, first version" }],
    videosAt: "end",
    galleryLayout: "grid",
    prototype: {
      title: "MIDI Guitar",
      alias: "midiguitar",
      year: 2026,
      description:
        "A Squier Mustang that sends MIDI. Hand height turns into CC and pitch bend, sent wirelessly to a receiver. Routed body, milled boards. Aalto Fab Lab final project.",
      specs: [{ label: "output", value: "CC · pitch bend" }],
      materials: ["Squier Mustang", "copper-clad board"],
      software: ["KiCad", "Arduino"],
      githubUrl: "https://github.com/Alejo-end/midiguitar",
      liveUrl: "https://digital-fabrication-1baba0.gitlab.io/assignments/final-project.html",
    },
    githubUrl: "https://github.com/Alejo-end/midiguitar",
    liveUrl: "https://alejo-end.github.io/reins/",
    year: 2026,
  },
  {
    title: "four",
    description:
      "Live sampler for norns with four stereo tracks. Each track records its own take and plays it back as tape, grains, one of two time stretches or Mutable Instruments Clouds, then through its own filter, two effects and sends. A tape loop under the tracks records what you play and cuts into eight pads. Scenes crossfade between any two sounds. I wrote the DSP that SuperCollider lacked in C++. In public beta, one line to install. The website goes through every page on the real screen.",
    materials: ["norns"],
    software: ["Lua", "SuperCollider", "C++", "softcut"],
    alias: "four",
    preview: { src: "/videos/four-preview.mp4", small: "/videos/four-preview-small.mp4", poster: "/videos/four-preview.jpg" },
    kind: "sound",
    icons: { icon: "/icons/four.svg", apple: "/icons/four-apple.png" },
    specs: [
      { label: "tracks", value: "4 stereo · 60 s takes" },
      { label: "voices", value: "PLAY · GRAIN · WARP · PV · CLOUD" },
      { label: "effects", value: "chorus · flanger · wobble · resonator · ring · echo · pitch · frequency shift · vowel" },
      { label: "space", value: "bucket brigade delay · eight-line room" },
      { label: "control", value: "3 keys · 3 encoders · grid · MIDI" },
      { label: "case", value: "printed shieldXL case, black PETG" },
      { label: "dsp", value: "own UGens in C++ (FourStretch)" },
    ],
    prototype: {
      title: "Mangler",
      alias: "mangler",
      year: 2026,
      description:
        "The one-track sampler four grew out of. Granular, time-stretch, slices, filter, delay, reverb, and two layer decks that looped like a pedal. Scenes, the orbit and erosion started here.",
      materials: ["norns"],
      software: ["Lua", "SuperCollider", "softcut"],
    },
    githubUrl: "https://github.com/Alejo-end/four",
    liveUrl: "https://alejo-end.github.io/four-site/",
    year: 2026,
    galleryLayout: "grid",
  },
  {
    title: "snu",
    description:
      "8-step sequencer for norns and grid. Four tracks, notes or CC, per-step velocity, length, mute and skip, pattern chaining. Screenshots come from a headless simulator I wrote.",
    materials: ["norns", "monome grid"],
    software: ["Lua", "PolyPerc"],
    alias: "snu",
    kind: "sound",
    githubUrl: "https://github.com/absurd-turtle/snu",
    year: 2026,
    galleryLayout: "grid",
  },
  {
    title: "H2H",
    description:
      "USB MIDI between two computers, both ways, no drivers, with a MIDI in and a MIDI out. One cable powers both sides. A panic button stops every note. Bare copper art under a thin coat: each unit ages its own way. Built and tested, in a frame you can print yourself. Updates and a test of every port run in the browser. A few spares: ask on GitHub.",
    materials: ["black FR-4", "OSP copper", "printed PLA frame", "hardwood", "M2 spacers"],
    software: ["KiCad", "FreeCAD", "Python", "Arduino", "TinyUSB"],
    alias: "h2h",
    preview: { src: "/videos/h2h-preview.mp4", small: "/videos/h2h-preview-small.mp4", poster: "/videos/h2h-preview.jpg" },
    kind: "hardware",
    specs: [
      { label: "ports", value: "2 × USB-C MIDI · TRS in · TRS out" },
      { label: "case", value: "70.2 × 49.4 × 13.4 mm, PCB plates in a printed frame" },
      { label: "alt case", value: "62.4 × 47.3 × 10.4 mm, hardwood, PCB lid" },
      { label: "update", value: "in Chrome or Edge, no program to install" },
      { label: "batch", value: "20, numbered" },
    ],
    prototype: {
      title: "MIDI Host-to-Host Bridge",
      alias: "midihost",
      year: 2026,
      description:
        "Rev 1. Board milled at the Fab Lab, printed case. In daily use between my norns and Ableton.",
      materials: ["copper-clad board", "3D-printed case"],
      software: ["KiCad", "FreeCAD", "Arduino", "TinyUSB"],
      githubUrl: "https://digital-fabrication-1baba0.gitlab.io/media/files/Midi2host.zip",
      liveUrl: "https://digital-fabrication-1baba0.gitlab.io/assignments/07_electronics-design.html",
    },
    liveUrl: "https://alejo-end.github.io/h2h/",
    year: 2026,
  },
  {
    title: "Analog Photography",
    description:
      "35mm on a Chinon CE-4 with a Pentax 50mm f/2.",
    materials: ["35mm film", "Chinon CE-4", "Pentax 50mm f/2"],
    alias: "film",
    kind: "image",
    year: 2025,
  },
  {
    title: "Sounds of the Weather Turning",
    description:
      "Max for Live effect. The live weather of a city moves a shimmer reverb, an echo, a delay and a Roar distortion, and draws the city's skyline under the sky of the hour. Version 2: Open-Meteo, no API key. Free on maxforlive.com soon.",
    software: ["Max for Live", "Ableton Live", "Max 9", "JavaScript", "p5.js"],
    specs: [
      { label: "version", value: "2.0, 10.2026" },
      { label: "cities", value: "29, each with its own skyline" },
      { label: "dials", value: "air quality · temperature · humidity · wind · pollution · precipitation · pressure" },
      { label: "effects", value: "shimmer · echo · delay · Roar, ABL objects" },
      { label: "data", value: "Open-Meteo, every 10 minutes" },
      { label: "sha-256", value: "3a7de8d866383e04d7b6bd4c55b8513583f1e130aa369051953d0eab958e8637" },
    ],
    alias: "weather",
    preview: { src: "/videos/weather-preview.mp4", small: "/videos/weather-preview-small.mp4", poster: "/videos/weather-preview.jpg" },
    kind: "sound",
    downloadUrl: "/downloads/sounds_of_the_weather_turning_v2.0.zip",
    prototype: {
      title: "Sounds of the Weather Turning 1.1",
      alias: "weather1",
      year: 2025,
      description:
        "The first version. Live air quality data from WAQI controls delay, reverb, echo and distortion. Needs a free WAQI API key. Started in the Computational Art class at Aalto.",
      software: ["Max for Live", "Ableton Live"],
      // The listing holds 1.1 until version 2 goes up.
      githubUrl: "https://maxforlive.com/library/device/14101/sounds-of-the-weather-turning",
      liveUrl: "https://youtu.be/wVJ3n1L9Egk",
    },
    year: 2025,
  },
  {
    title: "3D Printed Pinhole Photography",
    description:
      "3D printed pinhole camera. Several pinhole sizes and films, developed at home.",
    materials: ["3D-printed body", "film"],
    alias: "photo",
    kind: "image",
    year: 2024,
  },
  {
    title: "Norns Studies",
    description:
      "Soldered a norns shield. Scripts in Lua and SuperCollider since.",
    materials: ["norns shield"],
    software: ["Lua", "SuperCollider"],
    alias: "norns",
    kind: "sound",
    year: 2024,
  },
  {
    title: "MaxMSP Studies",
    description:
      "MaxMSP patches. A few exported with RNBO to run in the browser.",
    software: ["Max", "RNBO", "Jitter", "React", "TypeScript", "Next.js"],
    alias: "max",
    kind: "sound",
    year: 2024,
  },
  {
    title: "3D & Photogrammetry",
    description:
      "Scans in RealityScan, cleanup in Blender, a few shown on the web with Three.js.",
    software: ["RealityScan", "Blender", "Tinkercad", "Three.js", "React"],
    alias: "3dscanning",
    kind: "image",
    year: 2024,
  },
  {
    title: "Music Experiments",
    description:
      "Generative sketches in MaxMSP, norns and SuperCollider. Finished in Ableton.",
    materials: ["norns"],
    software: ["Max", "SuperCollider", "Strudel", "Ableton Live"],
    alias: "music",
    kind: "sound",
    year: 2024,
  },
  {
    title: "Live Coding",
    description:
      "Sets at algoraves. Music and visuals written live.",
    alias: "livecoding",
    kind: "sound",
    software: ["Hydra", "p5.js", "Strudel", "Max", "SuperCollider"],
    year: 2023,
  },
];

/** Catalog number, newest highest: "13". */
export function projectNo(project: Project): string {
    return String(projects.length - projects.indexOf(project))
}

export function getProjectByAlias(alias: string): Project | undefined {
    return projects.find(project => project.alias === alias)
}

