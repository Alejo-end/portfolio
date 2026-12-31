// The ADL monogram in 3D, shown over the page. It is loaded only when it is
// opened (AdlEggMark.tsx), so no page carries three.js on its first load.
// The strokes are the same points as the mark (AdlMark.tsx): a tube for each
// segment and a ball at each point, which gives the round caps and joins of
// the SVG. The light and the reflections are those of the four case on its
// own site: a dark studio with a soft box and two strip lights.
import * as THREE from 'three'
import { ADL_LINES } from './AdlMark'

// half the width of a stroke, in the mark's own units (2.22 across)
const R = 0.055
// the centre of the mark in its own units
const MID = 1.11
// radians a second of the idle turn
const TURN = 0.35

// The room the mark reflects: a dark box with a large soft box overhead, two
// tall strip lights behind and a dim card in front. The strips put a thin
// bright line along each tube, which keeps the strokes crisp.
function studio(): THREE.Scene {
    const s = new THREE.Scene()
    const room = new THREE.Mesh(new THREE.BoxGeometry(100, 60, 100), new THREE.MeshBasicMaterial({ color: 0x0d0e10, side: THREE.BackSide }))
    room.position.y = 20
    s.add(room)
    const panel = (w: number, h: number, k: number, x: number, y: number, z: number, tint = 0xffffff) => {
        const m = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(k), side: THREE.DoubleSide })
        )
        m.position.set(x, y, z)
        m.lookAt(0, 0, 0)
        s.add(m)
    }
    panel(44, 30, 2.6, -8, 44, 16, 0xfff8f0) // the soft box, above and a little to the front left
    panel(6, 46, 3.2, -40, 14, -26, 0xe8eeff) // strip, back left
    panel(6, 46, 3.6, 42, 12, -22, 0xe8eeff) // strip, back right
    panel(80, 20, 0.9, 0, -18, 44) // a wide card low in front
    return s
}

// Any CSS colour in sRGB, read back from a 2D canvas.
function cssRgb(css: string): [number, number, number] {
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    if (!c) return [0.95, 0.95, 0.95]
    c.fillStyle = css
    c.fillRect(0, 0, 1, 1)
    const [r, g, b] = c.getImageData(0, 0, 1, 1).data
    return [r / 255, g / 255, b / 255]
}

const points = () => ADL_LINES.map((l) => l.split(' ').map((p) => p.split(',').map(Number) as [number, number]))

/** Opens the monogram. Returns false, and changes nothing, without WebGL. */
export function openEgg(trigger: HTMLElement, closed: () => void): boolean {
    // The context is asked for here, so a browser without WebGL 2 gets nothing
    // and three.js has no failure to log.
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
    if (!context) return false
    let renderer: THREE.WebGLRenderer
    try {
        renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
    } catch {
        return false
    }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = matchMedia('(pointer: coarse)').matches
    renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2))
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.setClearColor(0x000000, 0)

    // The overlay: a modal dialog, so focus stays in it and the page behind is inert.
    const dialog = document.createElement('dialog')
    dialog.className =
        'adl-egg fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden border-0 bg-background p-0 text-foreground animate-in fade-in duration-300 focus:outline-none backdrop:bg-background'
    dialog.setAttribute('aria-label', 'ADL monogram')
    dialog.tabIndex = -1
    canvas.setAttribute('aria-hidden', 'true')
    canvas.className = 'block h-full w-full cursor-grab touch-none active:cursor-grabbing'
    const close = document.createElement('button')
    close.type = 'button'
    close.className =
        'adl-egg-close absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full border border-foreground bg-background text-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:bg-foreground focus-visible:text-background focus-visible:outline-none'
    close.setAttribute('aria-label', 'Close')
    close.innerHTML =
        '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>'
    dialog.append(canvas, close)
    document.body.appendChild(dialog)

    // The scene, lit and reflected like the four case.
    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const room = studio()
    const env = pmrem.fromScene(room, 0.02).texture
    pmrem.dispose()
    room.traverse((o) => {
        if (o instanceof THREE.Mesh) {
            o.geometry.dispose()
            ;(o.material as THREE.Material).dispose()
        }
    })
    scene.environment = env
    const key = new THREE.DirectionalLight(0xfffaf4, 2.0)
    key.position.set(-3, 4, 5)
    const rim = new THREE.DirectionalLight(0xd6e2ff, 2.4)
    rim.position.set(2.6, 1.4, -3)
    const fill = new THREE.HemisphereLight(0xa7adb8, 0x16171a, 0.5)
    scene.add(key, rim, fill)

    // The strokes take the page's ink, so the mark reads on a dark or a light page.
    const ink = new THREE.Color().setRGB(...cssRgb(getComputedStyle(dialog).color), THREE.SRGBColorSpace)
    const material = new THREE.MeshPhysicalMaterial({
        color: ink,
        metalness: 0,
        roughness: 0.42,
        specularIntensity: 0.8,
        sheen: 0.4,
        sheenRoughness: 0.6,
        sheenColor: 0xb8bec6,
    })

    // One tube per segment and one ball per point, each an instance of one shape.
    const segs: [THREE.Vector3, THREE.Vector3][] = []
    const dots: THREE.Vector3[] = []
    const at = ([x, y]: [number, number]) => new THREE.Vector3(x - MID, MID - y, 0)
    for (const line of points()) {
        const pts = line.map(at)
        pts.forEach((p, i) => {
            if (!dots.some((d) => d.distanceToSquared(p) < 1e-8)) dots.push(p)
            const q = pts[i + 1]
            if (q && q.distanceToSquared(p) > 1e-8) segs.push([p, q])
        })
    }
    const tubeGeo = new THREE.CylinderGeometry(R, R, 1, 20, 1, true)
    const ballGeo = new THREE.SphereGeometry(R, 20, 14)
    const tubes = new THREE.InstancedMesh(tubeGeo, material, segs.length)
    const balls = new THREE.InstancedMesh(ballGeo, material, dots.length)
    const m = new THREE.Matrix4()
    const up = new THREE.Vector3(0, 1, 0)
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3()
    segs.forEach(([a, b], i) => {
        const d = b.clone().sub(a)
        q.setFromUnitVectors(up, d.clone().normalize())
        s.set(1, d.length(), 1)
        m.compose(a.clone().add(b).multiplyScalar(0.5), q, s)
        tubes.setMatrixAt(i, m)
    })
    dots.forEach((p, i) => balls.setMatrixAt(i, m.makeTranslation(p)))
    const mark = new THREE.Group()
    mark.add(tubes, balls)
    scene.add(mark)
    // a click outside this sphere closes the overlay
    const bounds = new THREE.Sphere(new THREE.Vector3(), Math.hypot(MID, MID) + R)

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
    const fit = () => {
        renderer.setSize(innerWidth, innerHeight, false)
        camera.aspect = innerWidth / innerHeight
        // the whole mark fits the shorter side, with room around it
        const half = THREE.MathUtils.degToRad(camera.fov / 2)
        camera.position.set(0, 0, (bounds.radius * 1.35) / Math.sin(half) / Math.min(1, camera.aspect))
        camera.lookAt(0, 0, 0)
        camera.updateProjectionMatrix()
        draw()
    }

    // A slow idle turn; the pointer or the arrow keys turn it by hand.
    let yaw = reduce ? 0 : -0.5
    let pitch = 0
    let raf = 0
    let last = 0
    let dragging = false
    let moved = 0
    let px = 0
    let py = 0
    const draw = () => {
        mark.rotation.set(pitch, yaw, 0)
        renderer.render(scene, camera)
    }
    const tick = (t: number) => {
        raf = requestAnimationFrame(tick)
        const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
        last = t
        if (!dragging) yaw += dt * TURN
        draw()
    }
    // Without the idle turn, a frame is drawn only when something changed.
    const ask = () => {
        if (reduce) draw()
    }

    const ac = new AbortController()
    const on = { signal: ac.signal }
    const ray = new THREE.Raycaster()
    const hits = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect()
        ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera)
        return ray.ray.intersectsSphere(bounds)
    }
    canvas.addEventListener(
        'pointerdown',
        (e) => {
            dragging = true
            moved = 0
            px = e.clientX
            py = e.clientY
            canvas.setPointerCapture(e.pointerId)
        },
        on
    )
    canvas.addEventListener(
        'pointermove',
        (e) => {
            if (!dragging) return
            const dx = e.clientX - px
            const dy = e.clientY - py
            px = e.clientX
            py = e.clientY
            moved += Math.abs(dx) + Math.abs(dy)
            yaw += dx * 0.008
            pitch = THREE.MathUtils.clamp(pitch + dy * 0.008, -1.2, 1.2)
            ask()
        },
        on
    )
    const release = (e: PointerEvent) => {
        if (!dragging) return
        dragging = false
        last = 0
        // a click, not a drag, outside the mark closes it
        if (e.type === 'pointerup' && moved < 6 && !hits(e)) end()
    }
    canvas.addEventListener('pointerup', release, on)
    canvas.addEventListener('pointercancel', release, on)
    dialog.addEventListener(
        'keydown',
        (e) => {
            const step = 0.15
            if (e.key === 'ArrowLeft') yaw -= step
            else if (e.key === 'ArrowRight') yaw += step
            else if (e.key === 'ArrowUp') pitch = Math.max(-1.2, pitch - step)
            else if (e.key === 'ArrowDown') pitch = Math.min(1.2, pitch + step)
            else return
            e.preventDefault()
            ask()
        },
        on
    )
    // Esc is the dialog's own cancel, closed the same way as the button.
    dialog.addEventListener(
        'cancel',
        (e) => {
            e.preventDefault()
            end()
        },
        on
    )
    // a dialog the browser closes on its own is cleaned up the same way
    dialog.addEventListener('close', () => end(), on)
    close.addEventListener('click', () => end(), on)
    addEventListener('resize', fit, on)

    // The page stays where it is while the overlay is open. The site's own
    // cursor is drawn under the dialog, so the system cursor comes back.
    const html = document.documentElement
    const overflow = html.style.overflow
    const cursor = html.classList.contains('has-cursor')
    html.style.overflow = 'hidden'
    html.classList.remove('has-cursor')

    let done = false
    function end() {
        if (done) return
        done = true
        cancelAnimationFrame(raf)
        ac.abort()
        dialog.close()
        dialog.remove()
        tubeGeo.dispose()
        ballGeo.dispose()
        tubes.dispose()
        balls.dispose()
        material.dispose()
        env.dispose()
        renderer.dispose()
        renderer.forceContextLoss()
        html.style.overflow = overflow
        if (cursor) html.classList.add('has-cursor')
        trigger.focus({ preventScroll: true })
        closed()
    }

    dialog.showModal()
    // Focus the dialog, not the close button, so the key press that opened it does not close it.
    dialog.focus()
    fit()
    if (!reduce) raf = requestAnimationFrame(tick)
    return true
}
