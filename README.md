# MeetingCanvas

A **local-first, single-operator** tool for *live visual facilitation*. A host
authors data-driven **scenes**, runs them during a meeting, and pipes the output
into Zoom/Meet/etc. via **OBS Virtual Camera**. No backend, no accounts, no
realtime server — close your laptop's network and it still works.

## Two surfaces

- **Operator window** — the console. Two pages:
  - **Live** (`/`): webcam stage + host sidebar (run controls, gesture toggle, AI
    moment router, media tray).
  - **Creator**: scene list │ canvas + timeline │ inspector. Author each scene's
    hero visual and its overlay artifacts.
- **Output window** (`#output`): a chrome-free surface at a fixed **1920×1080**
  that renders *only* the active scene. OBS window-captures this. Driven by the
  operator window over a `BroadcastChannel`, so it stays in lockstep (WYSIWYG).

## Scenes are data; visuals are templates

A scene is `{ template, data }`. The hero visual is rendered by the template's
`Render(data)` — **nothing is hardcoded to a past event.** Artifacts (lower-thirds,
badges, callouts) float on top as an annotation layer.

Templates live in [`src/scene-templates/`](src/scene-templates/):

| Template | What it renders |
|---|---|
| `title` | Headline + kicker + subhead |
| `agenda` | Ordered list of topics |
| `presence` | A calm map of who's in the room |
| `timeline` | Milestones along a track |
| `gallery` | Swipeable images / clips |
| `network` | Nodes + connections (SVG) |
| `profile` | Spotlight a person / team / project |
| `quote` | A large pull-quote |
| `decision` | Decision surface (owner, action, date) |

### Adding a scene type is one registry entry

1. Add a Zod payload schema + inferred type in
   [`src/scene-templates/schema.ts`](src/scene-templates/schema.ts).
2. Add the id to `sceneTemplateIds`.
3. Create `src/scene-templates/templates/<id>.tsx` exporting a `SceneTemplate`
   (`schema`, `defaults`, `Render`, `Editor`) — mirror an existing one and reuse
   the shared editor primitives.
4. Register it in [`registry.ts`](src/scene-templates/registry.ts).

It's then covered by the registry + render smoke tests automatically.

## Sending scenes to a call (OBS)

1. Click **Output** in the header — a clean window titled *“MeetingCanvas —
   Output”* opens. Put it on a second monitor.
2. In OBS, add a **Window Capture** source and select that window.
3. **Start Virtual Camera** in OBS.
4. In Zoom/Meet, choose **OBS Virtual Camera** as your camera.

## Persistence

The source of truth is `localStorage`; sharing/backup is `.json`
**export / import**. All loaded and imported documents are validated and migrated
(v1 → v2) with Zod before use — malformed input can't poison your data
([`src/utils/documentSchema.ts`](src/utils/documentSchema.ts)).

## Develop

```bash
npm install
npm run dev        # operator window at the dev URL; output at <url>/#output
npm run typecheck  # tsc --noEmit
npm run lint
npm test           # vitest
npm run build
```

CI runs typecheck + lint + test + build on every push and PR
([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Keyboard (operator window)

`Space` pause · `←/→` or `[`/`]` prev/next · `v` viewer mode · `o` toggle
overlay · `a` auto-advance · `g` gesture control · `Ctrl/Cmd+Z` undo ·
`Ctrl/Cmd+Shift+Z` redo.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full design rationale.
