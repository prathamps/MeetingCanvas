# MeetingCanvas — Architecture & Product Design Doc

**Status:** Draft for review · **Date:** 2026-06-02 · **Author:** engineering review

---

## 0. TL;DR

MeetingCanvas presents itself as a tool for *live visual facilitation* — a host
prepares "scenes," runs them during a meeting, and AI/gesture routing surfaces the
right scene at the right moment.

In reality, **the current code is a reskinned demo, not a product.** Its two
load-bearing claims — (1) authorable scenes and (2) AI that routes the meeting —
are each either hardcoded or simulated. This doc names the real flaws precisely
(with file references), then proposes a target architecture and a phased path to
get there.

**Delivery model (settled, by design):** MeetingCanvas is a **local-first, single-
operator desktop tool**. The audience sees its output via **OBS Virtual Camera** —
OBS window-captures the app's output surface and pipes it into Zoom/Meet/etc. as a
virtual webcam. **There is deliberately no backend, no accounts, and no realtime
server, and there should never be one.** That is a sound choice; this doc designs
*with* it, not against it. The only real consequence is a requirement the current
code doesn't meet well: a clean, chrome-free output surface at a fixed broadcast
resolution that OBS can capture reliably (see §4.6).

The single most important finding:

> **Scene visuals are hardcoded to one specific past event and ignore the scene
> data entirely.** A "concept" scene *always* renders "The Butterfly Effect." A
> "profile" scene *always* renders the "Saahaya" background. A "media" scene
> *always* shows `/image/1.png`. The editor lets you change a scene's title,
> description, duration, and overlay badges — but **not the thing the audience
> actually looks at.** The product's core promise is structurally unfulfilled.

---

## 1. What the product claims to be

From the codebase and project notes:

- **Two surfaces.** Live Room (`/live`: webcam stage + dark host sidebar) and
  Creator (`/creator`: scene list | canvas | inspector + timeline).
- **Typed scenes.** `presence | concept | timeline | media | network | profile |
  closing` (`src/types/meetingCanvas.ts`).
- **Authoring.** Scenes, durations, overlay artifacts, and a timeline are editable
  and persisted.
- **Live intelligence.** An "AI moment router" surfaces scenes from meeting
  signals; MediaPipe hand gestures drive navigation.

That's a compelling product. The implementation delivers almost none of it.

---

## 2. Real flaws (diagnosis)

### 2.1 🔴 Critical — Scene visuals are hardcoded, event-specific, and data-blind

`SceneRenderer.tsx` maps each `scene.kind` to a fixed component that takes **no
scene data**:

```ts
// src/components/SceneRenderer/SceneRenderer.tsx — SceneVisual()
if (scene.kind === "concept")  return <Butterfly />     // hardcoded "The Butterfly Effect"
if (scene.kind === "presence") return <NetworkDots />   // 10 Math.random() dots, fixed
if (scene.kind === "timeline") return <Timeline />      // one hardcoded sliding-bar animation
if (scene.kind === "network")  return <NetworkGraph />  // fixed vis-network graph
if (scene.kind === "profile")  return <Saahaya />       // a single org's background image
// default → <Toastmasters /> (a Toastmasters-club branded background)
```

- `Butterfly.jsx` renders a literal hardcoded SVG path and the text **"The
  Butterfly Effect."** It cannot show anything else.
- `Saahaya.jsx` / `Toastmasters.jsx` are just `<div>`s with a fixed background
  image (`/saahayabackground.svg`, `/toastmasterbackground.svg`) — leftovers from
  specific events (a community org and a Toastmasters meeting).
- `NetworkDots.jsx` scatters 10 dots at `Math.random()` positions and writes the
  word "Present" in the middle. No data input.
- The only scene-data-driven visuals are the image/video carousels — and even the
  default "media" scene points at bundled demo PNGs (`/image/1.png …`).

**Consequence:** everything in the editor (`SceneEditor`, `ArtifactCanvasEditor`,
`ElementPalette`, the whole Creator page) is editing *metadata around an immutable
picture.* The artifact overlays (lower-thirds, badges, callouts) are the only
authorable visual layer, and they float on top of a fixed background. This is the
root cause that makes the product feel hollow.

### 2.2 🔴 Critical — The "AI moment router" is a regex toy, not AI

`src/utils/aiMomentRouter.ts` is ~30 lines of `RegExp.test()` against a string the
host **manually types into a textbox**:

```ts
{ pattern: /(date|timeline|roadmap|history)/, targetKind: "timeline" }, …
```

There is no transcription, no audio capture, no LLM, no meeting integration. The UI
even labels it "Simulated AI moment." The headline differentiator does nothing in a
real meeting — a human has to type a keyword to trigger a keyword match.

### 2.3 🟠 The OBS output surface is not OBS-grade (not a backend problem)

To be explicit: **the absence of a backend/realtime/audience server is not a flaw —
it is the intended design.** Delivery is via OBS Virtual Camera (operator captures
the app, OBS feeds Zoom/Meet). Local-first is correct and should be preserved.

The real, narrower problem is that the output the operator captures isn't built for
capture:

- **"Viewer mode" is just a CSS toggle** (`viewerMode` in `useMeetingRun`) on the
  *operator's own window*. It hides some chrome but still lives in the same
  document, at the browser's current size, mixed with operator state. OBS has no
  clean, isolated window to capture.
- **No fixed broadcast resolution / aspect.** A virtual cam wants a stable surface
  (e.g. 1920×1080, 16:9). The stage currently sizes to the panel layout; capture
  would inherit letterboxing, resize jitter, and whatever the operator's window
  happens to be.
- **No separation between "what the operator sees" and "what the camera sees."**
  The operator needs controls, confidence chips, next-scene preview; the audience
  must see *none* of that. Today they're the same surface.

So §4.6 is not "add an audience backend" — it's "give OBS one clean, fixed-size,
chrome-free window to capture." That is a local, frontend-only change.

### 2.4 🟠 State & architecture — one god-hook, deep prop drilling

`useMeetingRun()` (388 lines) owns persistence, the run clock, navigation, gesture
handling, AI routing, media mutation, undo/redo, and save status — then returns a
**40-key object**. `App.tsx` destructures it and threads ~30 individual props into
`HostPanel` and `CreatorPage`. No context, no reducer, no state machine. Adding a
field touches the hook, the return bag, `App`, and every intermediate component.

### 2.5 🟠 Run/timing model is fragile

- The clock is a 250ms `setInterval` accumulating `Date.now()` deltas
  (`useMeetingRun.ts:140`). It drifts, pauses incorrectly across tab-backgrounding,
  and resets on `activeScene?.id` change.
- Auto-advance fires from a **render effect** when `elapsedMs >= durationMs`
  (`:188`), which can double-fire and races with manual navigation.
- `SceneTimelineEvent.trigger` supports `manual | time | gesture | ai`, but the
  runtime only ever does manual + global auto-advance. **Per-event triggers are
  decorative** — the data model promises behavior the engine doesn't implement.

### 2.6 🟠 Code health — mixed JS/TS, dead code, demo cruft

- 6 untyped `.jsx` files (`Butterfly`, `Saahaya`, `Toastmasters`, `NetworkDots`,
  `NetworkGraph`, `Personalities`). `Personalities.jsx` appears unreferenced.
- Dead imports throughout (`import React`, `useAnimation` imported but unused in
  several components); invalid React props (`fill-rule`/`clip-rule` instead of
  camelCase).
- Heavyweight deps for tiny use: `p5`, `vis-network`/`vis-data`/`vis-util`,
  `react-bootstrap`, `react-responsive-carousel`. These inflate the bundle for one
  hardcoded graph and one carousel.
- Event-specific assets shipped in `public/` (`saahayabackground.svg`,
  `toastmasterscircle.svg`, butterfly art).

### 2.7 🟠 No tests, no docs, no CI

Zero test files, no README, no CI config, across ~5,000 LOC. `lint` exists but
there's no enforcement gate. Refactoring is unsafe.

### 2.8 🟡 Robustness & security

- `importDocument()` parses untrusted JSON and casts to `SceneDocument` with a
  shallow `Array.isArray` check — no schema validation, no version migration beyond
  a literal `version: 1`. Malformed/malicious docs can poison `localStorage`.
- `addMedia()` accepts arbitrary URL strings and infers type by extension regex; no
  validation, no CORS/sanitization story.
- Global `keydown` handler on `window` with only a tag-name guard
  (`App.tsx:34`) — brittle against contenteditable, custom widgets, modifier combos.

### 2.9 🟡 Gesture control: real but the wrong headline

`useGestureControls` genuinely runs MediaPipe Hands and classifies poses via
wrist-delta + finger-extension heuristics with a 1s debounce. But it's
calibration-free, misfire-prone, and runs continuously on the *same* webcam that
feeds the "stage." It's a neat demo, not a reliable primary control surface.

---

## 3. The core decision: what is this product?

You can't fix the architecture without fixing the thesis. The current code straddles
three different products. Pick one as the spine:

All options below stay **local-first / OBS-delivered / no backend** — that's fixed.
The fork is only about where the value concentrates.

| Option | One-liner | What it demands |
|---|---|---|
| **A. Live visual co-pilot** (recommended) | A facilitator runs data-driven visual scenes during a real meeting; optional AI listens to the transcript and *suggests* the next scene. | Real scene templates, a clean OBS output surface, optional client-side LLM routing. |
| **B. Authoring-first "visual deck"** | A better presentation tool: author rich, animated, data-bound scenes; run them live via OBS; AI/gesture optional. | Real scene templates + a strong editor + file import/export. AI is a nice-to-have. |
| **C. Keep the live-meeting AI ambition, drop authoring** | AI watches the call and auto-renders visuals; minimal human authoring. | Heavy AI investment; highest risk; needs reliable transcript access. |

**Recommendation: Option A**, built on a foundation that is *also* valid for B (a
real, data-driven scene engine). Treat AI and gesture as **optional assistive
layers on top of a tool that is fully usable without them.** This de-risks the
product: it's useful on day one even with the "AI" turned off, which is exactly
what the current version is not.

The rest of this doc designs for Option A.

---

## 4. Target architecture

### 4.1 Principles

1. **Scenes are data; visuals are templates that render data.** No scene's hero
   visual may be hardcoded. A "concept" scene renders *its own* concept text/art.
2. **The tool is useful with AI and gesture off.** Intelligence is additive.
3. **Local-first, no backend, ever.** Persistence is `localStorage` + file
   import/export. The "share" story is a `.json` file, not a server.
4. **The camera surface is separate from the operator surface.** What OBS captures
   is a clean, fixed-resolution output with zero operator chrome.
5. **One typed state container, one run engine, validated persistence.**
6. **Everything testable**; no untyped components.

### 4.2 System shape

Everything below runs in the browser on the operator's machine. No server.

```
  OPERATOR WINDOW (controls, never captured)        OUTPUT WINDOW (captured by OBS)
┌────────────────────────────────────────────┐    ┌──────────────────────────────┐
│  Creator (edit) │ Run Console │ Inspector/AI│    │  /output  —  chrome-free      │
│        │              │             │        │    │  fixed 1920×1080, 16:9        │
│        └── RunEngine (state machine) ◄───────┤    │  renders active scene via     │
│            MeetingStore (typed, Zod)         │    │  the SAME template Render()   │
└──────┬───────────────┬──────────────┬────────┘    └──────────────▲───────────────┘
       │ persist       │ assist        │ run state broadcast        │
       ▼               ▼               └── BroadcastChannel ────────┘
 ┌───────────┐  ┌──────────────────┐                    │
 │localStorage│ │ Intelligence     │            ┌───────┴────────┐
 │ + .json    │ │ (client-side LLM,│            │ OBS window-cap │
 │ import/exp │ │  user API key,   │            │   → Virtual Cam│
 │ (no server)│ │  optional)       │            │   → Zoom/Meet  │
 └───────────┘  └──────────────────┘            └────────────────┘
```

The operator drives from the main window; a pop-out `/output` window subscribes to
run state over `BroadcastChannel` and renders *only* the active scene at a fixed
resolution. OBS window-captures `/output` (never the operator window) and exposes it
as a virtual camera. Same `Render()` code in both windows → WYSIWYG.

### 4.3 The scene engine (the centerpiece)

Replace the kind→hardcoded-component switch with a **template registry**. A scene
template is a pure function of typed props.

```ts
// Each scene = template id + validated data payload
type SceneTemplateId = "title" | "agenda" | "timeline" | "gallery" |
                       "network" | "profile" | "quote" | "poll" | "decision"

interface SceneTemplate<T> {
  id: SceneTemplateId
  schema: ZodSchema<T>                 // validates the scene's data
  defaults: () => T
  Editor: React.FC<{ value: T; onChange: (t: T) => void }>  // authoring UI
  Render: React.FC<{ value: T; phase: RunPhase }>           // live + viewer output
  thumbnail: React.FC<{ value: T }>
}

const registry: Record<SceneTemplateId, SceneTemplate<unknown>>
```

- `Render` is shared by the operator preview **and** the `/output` window OBS
  captures — same pixels everywhere (see §4.6).
- `Editor` is generated per template, so adding a scene type = adding one registry
  entry, not editing a giant switch.
- The current hardcoded components become *one* template each, generalized to read
  data: `Timeline` → a `timeline` template that renders the scene's events;
  `NetworkGraph` → a `network` template that renders the scene's nodes/edges;
  `Butterfly`/`Saahaya`/`Toastmasters` → deleted (or demoted to optional "themed
  background" assets a `title` template can choose).

This single change is what converts the editor from "rename the picture" into "build
the picture," and is the highest-leverage work in the whole plan.

### 4.4 State & run engine

- **One store** (Zustand or `useReducer` + Context) with slices: `document`,
  `run`, `ui`, `intelligence`. Kills the 40-key hook and prop drilling.
- **RunEngine as an explicit state machine** (XState or a small typed reducer):
  states `idle → running → paused → ended`; events `NEXT, PREV, GOTO, TICK,
  TRIGGER(sceneId)`. This makes the currently-decorative per-event triggers
  (`time | gesture | ai`) *actually drive* transitions, and removes the
  render-effect auto-advance race.
- **One clock** via `requestAnimationFrame` + timestamp, tab-visibility aware,
  pause/resume correct.

### 4.5 Persistence & data

- **Zod schemas** for `SceneDocument` and every template payload; validate on load
  and on import (fixes §2.8). Versioned migrations (`v1 → v2 …`) instead of a frozen
  literal.
- **No backend.** Source of truth is `localStorage`; the sharing/backup story is
  `exportDocument()` / `importDocument()` `.json` files — both already exist
  (`src/utils/sceneDocument.ts`), just harden them with schema validation. A future
  "open recent / file handle" via the File System Access API is the *only* storage
  upgrade worth considering, and it's still 100% local.
- **Document = source of truth; runtime scenes derived** — keep the existing clean
  `getRuntimeScenes(document)` split, it's one of the better parts of the code.

### 4.6 OBS output surface (frontend-only, no server)

The goal is one clean window OBS can window-capture and expose as a virtual cam.

- **A dedicated `/output` route** that renders *only* the active scene's template
  `Render()` — no panels, no controls, no AI chips. This replaces the `viewerMode`
  CSS toggle with a genuinely separate surface.
- **Fixed broadcast resolution.** Render into a 1920×1080 (configurable, 16:9) stage
  that letterbox-scales to whatever window OBS captures, so the captured pixels are
  stable regardless of the operator's monitor. A `transform: scale()` fit wrapper is
  enough; no canvas/WebGL required.
- **Driven by `BroadcastChannel`.** The operator pops out `/output` into its own
  window (or a second monitor); it subscribes to run state (`activeSceneId`, phase,
  artifact visibility) and stays in lockstep with the console. Same `Render()` code
  → WYSIWYG between what the operator previews and what the camera shows.
- **Capture guidance in-app.** A one-time "Set up OBS" helper: add a Window Capture
  of the `MeetingCanvas — Output` window, then Start Virtual Camera. Optionally
  detect the recommended window title for the user.
- Why a separate window and not just OBS-cropping the operator screen: it survives
  the operator resizing panels, opening the inspector, or moving the mouse — none of
  that leaks into the camera.

### 4.7 Intelligence layer (optional, isolated, still no backend)

- Replace the regex router with a real pipeline behind a clean interface
  `suggestScene(transcriptWindow, scenes) → { sceneId, confidence, rationale }`.
- **Client-side, bring-your-own-key.** Source transcript from the Web Speech API (or
  the meeting platform's live captions the operator pastes/pipes in); route with a
  direct call to the Claude API using a key the operator stores locally. This is a
  network call to a third-party API, *not* a backend you run or maintain — consistent
  with the no-server rule. If even that's unwanted, the layer is fully omittable.
- **Suggest, don't auto-switch.** Surface a "Claude suggests → Decision Surface
  [Go]" chip the operator accepts. Keeps a human in control and makes wrong guesses
  harmless. Fully removable without breaking the app.
- Gesture control: keep as an *opt-in accessibility/presenter-remote* feature, not a
  headline; add a calibration step and an on-screen confidence indicator.

### 4.8 Code health baseline

- Convert all `.jsx` → typed `.tsx`; delete `Personalities` and event-specific
  assets/components.
- Audit deps: drop `p5`, `react-bootstrap`, `react-responsive-carousel` unless a
  template genuinely needs them; keep `vis-network` only if the network template
  does. Target a meaningfully smaller bundle.
- Add **Vitest + React Testing Library** (engine reducer, scene-document utils, zod
  schemas, template render smoke tests) and **Playwright** for the run/edit happy
  paths. Wire a CI gate: typecheck + lint + test.
- Add a real `README` and keep this doc current.

---

## 5. Phased plan

Each phase ships something usable; no big-bang rewrite.

**Phase 0 — Stop the bleeding (1 wk).** Add Vitest + CI gate; convert `.jsx`→`.tsx`;
delete dead code/assets; add Zod validation to load/import. *No behavior change, safe
floor for refactoring.*

**Phase 1 — Scene engine (2–3 wks, highest leverage).** Introduce the template
registry. Migrate `gallery` (from the carousels) and `timeline`/`network` (generalized
from the hardcoded ones) to **read scene data**. Wire the per-template `Editor`.
*Now the editor actually authors visuals.* Delete Butterfly/Saahaya/Toastmasters.

**Phase 2 — OBS output surface (1 wk).** Dedicated `/output` route at fixed 1920×1080,
pop-out window driven by `BroadcastChannel`, letterbox-fit scaling, plus an in-app
"Set up OBS Virtual Camera" helper. *Now the product is actually deliverable into a
call — the core workflow works end to end.* (Brought forward from later because, with
the no-backend/OBS model, this *is* the delivery mechanism, not a nice-to-have.)

**Phase 3 — State & run engine (1–2 wks).** Replace `useMeetingRun` god-hook with a
typed store + RunEngine state machine. Make timeline `trigger` values real. Fix the
clock and auto-advance race. (The `BroadcastChannel` sync from Phase 2 rides on this
store cleanly.)

**Phase 4 — Real intelligence (2–4 wks, optional).** Client-side transcript (Web
Speech API) + Claude scene suggestions behind the `suggestScene` interface, with a
locally stored API key, surfaced as accept-able prompts. No server.

*(No backend phase — by design. "Sharing" = `.json` export/import, hardened in
Phase 0.)*

---

## 6. What to keep

Not everything is wrong — preserve these:

- The **document/runtime split** (`SceneDocument` + `getRuntimeScenes`) is a clean,
  correct model. Build the engine on it.
- **Undo/redo** (`useDocumentHistory`) is small and works; keep it.
- The **artifact overlay system** (% coordinates, drag/resize) is a legitimate
  feature — it becomes the *annotation layer on top of* real templates.
- The dark, dense, After-Effects-style UI direction is solid for an operator console.

---

## 7. Success criteria

The redesign is working when:

1. A user can create a scene whose **main visual they fully authored** — no two
   meetings look identical unless the author wants them to.
2. The operator can point **OBS Window Capture at a clean `/output` window**, start
   the Virtual Camera, and the audience sees the scenes with zero operator chrome,
   at a stable resolution.
3. The app is **fully usable with AI and gesture disabled**, and **runs with no
   server** — close the laptop's network and it still works.
4. Adding a new scene type is **one registry entry**, covered by tests.
5. `typecheck + lint + test` gate every change in CI.
