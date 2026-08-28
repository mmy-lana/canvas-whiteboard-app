# PLAN.md — Canvas Whiteboard Fix Plan

> **Previous build plan superseded.** This document is no longer the original
> build plan; it is the scoped **fix plan** for the reported bug set. The app is
> already built (10 commits, `pnpm lint`/`pnpm build` green, `pnpm test` green
> modulo one pre-existing flaky test — see §6 Notes). This plan only repairs the
> reported defects; it does not re-scaffold.

---

## 0. Scope summary

Three bug areas, in priority order:

1. **Canvas Navigation & Viewport Controls** (highest)
2. **Broken Tools & State Glitches** (text, select transform, stamps, magnetic snap)
3. **UI Chrome, Glassmorphism, Responsiveness, Retina rendering**

All changes are pure frontend. No backend, no new dependencies, no folder
restructuring. Domain layer (`src/domain/**`) stays framework-agnostic.
TypeScript strict + `verbatimModuleSyntax` + `eslint-plugin-react-hooks` v7
rules must stay satisfied.

---

## 1. Root-cause analysis (per bug area)

Quoted code is the actual buggy code found in the repo, with `file:line`.

### 1.A Canvas Navigation & Viewport Controls

#### RC-1 — Wheel handler always zooms; never pans (trackpad two-finger swipe zooms erratically)
`src/hooks/useCanvasEngine.ts:214-224`
```ts
const onWheel = (e: WheelEvent) => {
  e.preventDefault()
  const rect = canvas.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15
  const camera = getState().camera
  const point = screenToWorld({ x, y }, camera)
  dispatch({ type: 'ZOOM_AT', point, zoom: clampZoom(camera.zoom * factor) })
  requestRender()
}
```
**Mechanism:** Every wheel event — whether a trackpad two-finger swipe
(`e.ctrlKey === false`, has `deltaX`/`deltaY`) or a pinch / Ctrl+Wheel / Cmd+Wheel
(`e.ctrlKey === true`, large `deltaY`) — is routed to `ZOOM_AT`. There is no pan
branch, so a normal two-finger swipe zooms instead of panning. The `ZOOM_AT`
anchoring math itself is correct (`zoomAtPoint` in `src/domain/canvas/camera.ts:21`
keeps the world point under the cursor fixed); only the dispatch decision is wrong.

#### RC-2 — panTool uses cumulative deltas from `dragStartPointer` and never updates it → drift + perceived inversion
`src/domain/tools/panTool.ts:16-25`
```ts
onPointerMove(evt: PointerEvt, ctx: ToolContext): void {
  const t = ctx.transient
  if (t.mode !== 'pan' || !t.dragStartPointer) return
  const dx = evt.x - t.dragStartPointer.x          // CUMULATIVE from start
  const dy = evt.y - t.dragStartPointer.y
  const zoom = ctx.getCamera().zoom
  if (dx !== 0 || dy !== 0) {
    ctx.dispatch({ type: 'PAN_BY', dx: -dx / zoom, dy: -dy / zoom })
  }
}
```
**Mechanism:** `dx,dy` is the **cumulative** displacement from
`t.dragStartPointer`, but `t.dragStartPointer` is never updated after `onPointerDown`
and `PAN_BY` **adds** to the camera each move. So each move re-applies the full
cumulative delta on top of the previous cumulative deltas.

Trace (zoom=1, start at screen x=100, camera.x=0):
- move to 110 (dx=10) → `PAN_BY(-10)` → camera.x = -10
- move to 120 (dx=20) → `PAN_BY(-20)` → camera.x = -30 (content already 10px ahead of cursor)
- move back to 110 (dx=10) → `PAN_BY(-10)` → camera.x = -40 (content keeps moving **right** while cursor moved **left**)

The cursor reversing direction does not reverse the pan, because the cumulative
delta stays positive until the cursor crosses back past the start. **This is the
"pan inversion" the report describes** — the sign `-dx/zoom` is actually correct
for grab-to-pan (drag right → content follows right); the cumulative
re-application is what inverts the perceived direction and causes jitter/drift.

#### RC-3 — Middle mouse button (e.button === 1) is not routed to pan
`src/hooks/useCanvasEngine.ts:248-276`
```ts
const handlePointerDown = useCallback(
  (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    ...
    const state = getState()
    const effectiveTool = spaceHeld.current || state.tool === 'pan' ? 'pan' : state.tool
    const controller = getTool(effectiveTool)
    const evt = toPointerEvt(e, 'down', pt)
    controller.onPointerDown?.(evt, makeToolContext())
    ...
```
**Mechanism:** `effectiveTool` only becomes `pan` for spacebar-held or the
explicitly selected pan tool. `e.button === 1` (middle mouse) is never inspected,
so middle-click-drag runs the active tool instead of panning. Additionally,
`PointerEvt` (`src/types/tools.ts:6-18`) has no `button` field, so even if a tool
wanted to inspect it, it couldn't — `toPointerEvt` (`src/hooks/usePointerEvents.ts:15-28`)
does not forward `e.button`.

#### RC-4 — Two-pointer touch pinch has a feedback loop → jitter
`src/hooks/useCanvasEngine.ts:285-298`
```ts
const startMidWorld = screenToWorld(pinch.startMid, pinch.startCamera)
const currentMidWorld = screenToWorld(mid, getState().camera)        // uses CURRENT camera
dispatch({ type: 'PAN_BY', dx: currentMidWorld.x - startMidWorld.x, dy: currentMidWorld.y - startMidWorld.y })
const newZoom = clampZoom(pinch.startCamera.zoom * (currentDistance / pinch.startDistance))
dispatch({ type: 'ZOOM_AT', point: screenToWorld(mid, getState().camera), zoom: newZoom })  // uses CURRENT camera again
```
**Mechanism:** The pan delta and the zoom anchor are both computed from
`getState().camera` — the camera that the *previous* pinch frame already
mutated via `PAN_BY`. Each frame's pan changes the camera, which changes the
world point under the midpoint, which changes the next frame's pan delta → a
self-reinforcing feedback loop = visible jitter. (Related to RC-1's pinch goal;
not explicitly called out but is the touch equivalent of pinch-to-zoom and is
clearly broken under "Canvas Navigation & Viewport Controls".)

#### RC-5 — `useCameraControls.zoomTo` anchors at screen (0,0) instead of viewport center
`src/hooks/useCameraControls.ts:18`
```ts
const zoomTo = useCallback((zoom: number) => engine.zoomAtScreen(0, 0, zoom), [engine])
```
**Mechanism:** `zoomAtScreen(0, 0, zoom)` keeps the **top-left corner** fixed
under zoom, so zooming from the Zoom control shifts content toward the
top-left. It should anchor at the viewport center.

---

### 1.B Broken Tools & State Glitches

#### RC-6 — `pointerDown` silently destroys in-flight text edits (no commit)
`src/hooks/useCanvasEngine.ts:262-265`
```ts
// Commit any in-flight text edit before starting a new gesture.
if (transientRef.current.editingText) {
  transientRef.current.editingText = null
}
```
**Mechanism:** The comment says "commit", but the code only **nulls**
`editingText`. The live text the user typed lives in the `TextEditor`
textarea's local `useState` (`src/organisms/TextEditorOverlay.tsx:31`),
which is inaccessible from the engine. Nulling `editingText` unmounts the
textarea before its `onBlur`/Enter can call `engine.commitTextEdit`, so the
typed text is lost whenever the user clicks elsewhere.

#### RC-7 — TextEditorOverlay never mounts (ref mutation does not trigger React re-render)
`src/organisms/TextEditorOverlay.tsx:22-27`
```ts
export function TextEditorOverlay() {
  const { engine } = useWhiteboard()
  const editing = engine.transient.editingText   // reads a MUTABLE REF during render
  if (!editing) return null
  return <TextEditor key={editing.shape.id} shape={editing.shape} />
}
```
`src/domain/tools/textTool.ts:15-20`
```ts
onPointerDown(evt: PointerEvt, ctx: ToolContext): void {
  const world = ctx.screenToWorld({ x: evt.x, y: evt.y })
  const draft: TextShape = createText(world.x, world.y, '', ctx.getStyle(), TEXT_FONT_SIZE)
  ctx.transient.editingText = { shape: draft }    // mutates a ref; NO dispatch
  ctx.requestRender()
}
```
`src/hooks/useCanvasEngine.ts:340-350` (double-click) does the same:
```ts
if (hit && isText(hit.shape)) {
  transientRef.current.editingText = { shape: hit.shape }   // ref only
  requestRender()
}
```
**Mechanism:** `engine.transient.editingText` is a `useRef` value
(`src/hooks/useCanvasEngine.ts:88`). Setting it does **not** change reducer
state, so `WhiteboardContext` (`src/state/WhiteboardContext.tsx:40`) never
emits a new `value`, so consumers never re-render, so `TextEditorOverlay`'s
`if (!editing) return null` never re-evaluates. `requestRender()` only
schedules a canvas rAF redraw — it does **not** re-render React. **Result:
clicking with the Text tool and double-clicking an existing text shape both
fail to open the editor.**

#### RC-8 — `UPDATE_SHAPES` append semantics — ALREADY CORRECT (verify + lock with test)
`src/domain/tools/toolTypes.ts:17-22`
```ts
export function replaceByIds(shapes: Shape[], updated: Shape[]): Shape[] {
  const map = new Map(updated.map((s) => [s.id, s]))
  const existing = shapes.map((s) => map.get(s.id) ?? s)
  const added = updated.filter((s) => !shapes.some((existingShape) => existingShape.id === s.id))
  return [...existing, ...added]                      // upsert: new ids APPENDED
}
```
`src/state/whiteboardReducer.ts:129-137`
```ts
case 'UPDATE_SHAPES': {
  const next = replaceByIds(state.shapes, action.shapes)   // upsert → appends new text drafts
  const nextState = action.history === false ? { ...state, shapes: rebindConnectors(next) } : commit(state, next)
  ...
```
**Mechanism:** This is **not** a bug — `replaceByIds` is already an upsert that
appends unknown ids, and `commitTextEdit` (`src/hooks/useCanvasEngine.ts:427-444`)
dispatches `UPDATE_SHAPES` with the draft text shape, so a new text shape **is**
appended on commit. The report's requirement ("UPDATE_SHAPES must append new
text shapes if their ID is not yet present") is already satisfied. Action here
is **verify + add a regression test** to lock the behavior (no production code
change expected).

#### RC-9 — Rotated single-shape resize uses the world AABB instead of the shape's local bounds → wrong resize
`src/domain/tools/selectTool.ts:72-110` (rotated branch)
```ts
function resizePreview(ctx: ToolContext, world: Vec2): Shape[] {
  ...
  const shapes = t.dragStartShapes ?? []
  if (shapes.length === 1) {
    const shape = shapes[0]
    if (isBboxShape(shape)) {
      const b = bboxOf(shape)                              // WORLD AABB (rotatedBounds), NOT local bounds
      if (shape.rotation !== 0) {
        const center = rectCenter(b)
        const localPointer = rotatePoint(world, center, -shape.rotation)
        const localBounds = adjustBounds(b, handle, localPointer)   // mixes world-AABB b with local-frame pointer
        const resized: Shape = {
          ...shape,
          x: localBounds.x, y: localBounds.y,             // assigned to shape.x/y (LOCAL coords)
          w: Math.max(MIN_RESIZE, localBounds.w),
          h: Math.max(MIN_RESIZE, localBounds.h),
        }
        return [resized]
      }
```
**Mechanism:** `bboxOf(shape)` returns `rotatedBounds({x,y,w,h}, rotation)`
(`src/domain/shapes/shapeGeometry.ts:15-30` + `src/lib/geometry.ts:73-77`) —
the **world-axis-aligned** bounding box, which is larger than the shape's local
box for any non-zero rotation. `localPointer` is correctly rotated into the
shape's local (unrotated) frame, but `adjustBounds` is then called with `b`
(the world AABB) while `localPointer` is in the local frame — a **coordinate
frame mismatch**. The resulting `localBounds` is then written into `shape.x/y/w/h`
(which are local-frame values), so the resized shape is wrong. For rotation 0,
`bboxOf` returns the local box unchanged, which is why only rotated shapes are
broken.

#### RC-10 — Select move/resize snapshot — ALREADY CORRECT (verify)
`src/domain/tools/selectTool.ts:30-56` (startMove/startResize/startRotate) already
does `t.dragStartShapes = selectionShapes(ctx).map((s) => structuredClone(s))`
and the move/resize/rotate branches (lines 174-216) recompute from
`t.dragStartShapes` / `t.startWorld` / `t.dragStartBounds` every frame. So the
"exponential jumping / shape corruption" the report warns about is **already
prevented** for move/resize/rotate. Action: **verify** (no change), plus fix
RC-9 for the rotated case.

#### RC-11 — Stamp screenToWorld — ALREADY CORRECT (verify)
`src/hooks/useCanvasEngine.ts:357-367` (drop) and `:418-425` (placeStampAtScreen):
```ts
// drop
const world = screenToWorld(offsetInCanvas(e), getState().camera)
placeStampAt(kind, world, makeToolContext())
// mobile tap
const vp = engine.getViewport()
engine.placeStampAtScreen(kind, vp.width / 2, vp.height / 2)   // viewport center → world
```
`offsetInCanvas` (`src/hooks/usePointerEvents.ts:8-12`) correctly converts the
drop client coords to canvas-relative CSS px; `screenToWorld`
(`src/lib/transform.ts:8-10`) correctly converts those to world. Mobile tap uses
`vp.width/2, vp.height/2` (canvas center in CSS px) then `placeStampAtScreen`
converts via `screenToWorld`. **Both are correct.** Action: verify only. (Minor
related nit: `src/molecules/StampCard.tsx:42-46` onClick also dispatches
`stampsOpen:false`, which on desktop collapses the floating panel even though
desktop uses drag — optional UX guard, see §2.C.)

#### RC-12 — Magnetic connectors / rebindConnectors — ALREADY FUNCTIONAL (verify + test)
`src/domain/algorithms/magneticSnap.ts:44-64` `rebindConnectors` recomputes bound
arrow/dimension endpoints from the target shape's current connection points
(rotation-aware via `connectionPoint` in `src/domain/shapes/shapeGeometry.ts:123-146`).
`arrowTool`/`dimensionTool` call `findSnapPoint` + `bindingFromSnap` on down and
move (`src/domain/tools/arrowTool.ts:54-79`, `dimensionTool.ts:42-68`). The
reducer runs `rebindConnectors` on every `UPDATE_SHAPES` commit and on the
`history:false` path (`src/state/whiteboardReducer.ts:71-72,129-137`). The
select tool runs `rebindConnectors(previewShapes)` on every move frame
(`src/domain/tools/selectTool.ts:182,194,210`) so connectors follow live. The
snap indicator is drawn by `overlayRenderer.ts:49-68`. **Functional.** Action:
verify + add a live-rebind regression test (the existing
`src/domain/algorithms/__tests__/magneticSnap.test.ts` covers `rebindConnectors`
on a single moved shape; add a multi-shape move + connector case).

---

### 1.C UI Chrome, Glassmorphism, Responsiveness, Retina

#### RC-13 — `drawImage(gridCache, 0, 0)` double-scales by dpr → blurry / clipped grid on Retina
`src/domain/canvas/renderer.ts:56-62`
```ts
ctx.setTransform(dpr, 0, 0, dpr, 0, 0)                  // user unit = 1 CSS px
ctx.fillStyle = theme.canvasBg
ctx.fillRect(0, 0, viewport.width, viewport.height)
if (grid.visible && gridCache) {
  ctx.drawImage(gridCache, 0, 0)                         // <-- BUG
}
```
**Mechanism:** `gridCache` is created by `renderGridCache`
(`src/domain/canvas/gridRenderer.ts:61-67`) with
`canvas.width = round(viewport.width * dpr)` and **no `style.width`/`style.height`**
set, so its intrinsic size (what `drawImage(img, 0, 0)` uses for destination
dimensions) is `width*dpr × height*dpr` **device pixels**. Drawn under the
`setTransform(dpr,…)` user space, the destination becomes
`width*dpr × dpr = width*dpr²` device pixels — i.e. **scaled by dpr twice**. On a
2× display the grid is drawn 2× too large and only its top-left quadrant is
visible (clipped to the canvas). On dpr=1 it happens to look right, which is why
it was missed. The identical bug exists in PNG/WebP export:
`src/domain/export/exportPng.ts:48-49`
```ts
const cache = renderGridCache({ theme, grid: options.grid, camera: gridCamera, viewport: gridViewport })
ctx.drawImage(cache, 0, 0)                               // <-- same BUG
```
(`gridViewport.dpr = pixelScale`, so the cache is `viewBox.w*pixelScale` px
intrinsic, drawn under `setTransform(pixelScale,…)` → `viewBox.w*pixelScale²`
device px.)

#### RC-14 — Overlay selection outline line-width scales the wrong way at zoom < 1
`src/domain/canvas/overlayRenderer.ts:106-118`
```ts
ctx.setTransform(dpr, 0, 0, dpr, 0, 0)                   // SCREEN-space (CSS px)
...
ctx.lineWidth = 1.5 / Math.min(1, camera.zoom)           // <-- BUG
ctx.setLineDash([6, 4])
drawScreenRect(ctx, screen)
```
**Mechanism:** The overlay draws in **screen space** (transform is dpr-only, no
camera zoom), so `lineWidth` is in CSS px and should be a constant. Instead
`Math.min(1, camera.zoom)` is `1` when zoom >= 1 (lineWidth 1.5, fine) but
`camera.zoom` when zoom < 1, making `lineWidth = 1.5/zoom` **larger** as you zoom
out — the selection dashed outline gets thicker at low zoom, which is backwards.

#### RC-15 — Floating glass panels swallow pointer events on their padding (no pointer-events isolation)
`src/organisms/TopBar.tsx:30`, `ToolDock.tsx:22-53`, `PropertiesPanel.tsx:33-46`,
`StampLibrary.tsx:37-77`, `MinimapRadar.tsx:80` all render the glass panel as a
single hit target:
```tsx
<header inert={interacting} className="safe-top fixed inset-x-0 top-0 z-20">
  <div className="glass-panel ..."> ... <IconButton/> ... </div>
</header>
```
**Mechanism:** The wrapper has `inert={interacting}` (disables interaction
*during* a gesture) but **no `pointer-events-none`**, and the `glass-panel` div
with its padding is a normal pointer target. So clicking on the pill's padding
or gaps (between IconButtons) **swallows** the pointer event instead of letting
it fall through to the canvas — you cannot start a marquee/select by clicking
"through" a toolbar. `inert` makes the element non-interactive but it is still a
hit target, so it does not pass the event through. The fix is the standard
non-blocking overlay pattern: wrapper `pointer-events-none`, only the actual
interactive children `pointer-events-auto`.

> **Mobile layout note:** the bottom docks (`ToolDock` mobile at `bottom-3`,
> `PropertiesPanel` Tune button at `bottom-24 left-3`, `StampLibrary` mobile
> button at `bottom-24 right-3`) intentionally float over the full-bleed canvas.
> With pointer-events isolation, drawing gestures pass through the dock
> background to the canvas, so the docks no longer block drawing. Safe-area
> padding is already present via `safe-bottom` / `safe-top`
> (`src/index.css:101-107`). No canvas-shrink refactor is required.

---

## 2. Fix design (per area)

### 2.A Navigation & Viewport

**F-1 Wheel split — `src/hooks/useCanvasEngine.ts` `onWheel`.**
Replace the body with a ctrl/meta branch:
```ts
const onWheel = (e: WheelEvent) => {
  e.preventDefault()
  const rect = canvas.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  const camera = getState().camera
  if (e.ctrlKey || e.metaKey) {
    // Pinch-to-zoom (trackpad), Ctrl+Wheel, Cmd+Wheel → zoom anchored at pointer.
    // Exponential factor keeps fine trackpad pinches smooth (deltas vary 1..100+).
    const factor = Math.exp(-e.deltaY * 0.0015)         // deltaY<0 → factor>1 (in)
    const point = screenToWorld({ x, y }, camera)
    dispatch({ type: 'ZOOM_AT', point, zoom: clampZoom(camera.zoom * factor) })
  } else {
    // Two-finger swipe / standard mouse wheel → pan (content follows fingers).
    const zoom = camera.zoom
    dispatch({ type: 'PAN_BY', dx: -e.deltaX / zoom, dy: -e.deltaY / zoom })
  }
  requestRender()
}
```
Keep the listener registered with `{ passive: false }` so `preventDefault()` works
(already the case at line 225). Target behavior: pinch/Ctrl/Cmd+wheel zooms at
the cursor; plain wheel pans with content following the fingers (drag right →
content moves right), no erratic zoom.

**F-2 panTool incremental deltas — `src/domain/tools/panTool.ts`.**
Keep the grab-to-pan sign `-dx/zoom` (correct: drag right → content right).
Switch to per-move incremental deltas by updating `dragStartPointer` each move:
```ts
onPointerMove(evt: PointerEvt, ctx: ToolContext): void {
  const t = ctx.transient
  if (t.mode !== 'pan' || !t.dragStartPointer) return
  const dx = evt.x - t.dragStartPointer.x
  const dy = evt.y - t.dragStartPointer.y
  const zoom = ctx.getCamera().zoom
  if (dx !== 0 || dy !== 0) {
    ctx.dispatch({ type: 'PAN_BY', dx: -dx / zoom, dy: -dy / zoom })
    t.dragStartPointer = { x: evt.x, y: evt.y }     // incremental: next delta is from here
  }
}
```
This makes the total pan exactly the total cursor displacement (sub-pixel FP
error only), eliminating both the drift and the perceived inversion when the
cursor reverses. `onPointerDown`/`onPointerUp`/`onPointerCancel` unchanged
(they already set/clear `dragStartPointer` and `mode`).

**F-3 Middle-click pan — `src/types/tools.ts` + `src/hooks/usePointerEvents.ts` +
`src/hooks/useCanvasEngine.ts`.**
- Add `button: number` to `PointerEvt` (`src/types/tools.ts`).
- Forward it in `toPointerEvt`: `button: e.button` (`src/hooks/usePointerEvents.ts`).
- In `handlePointerDown`, include middle button in the pan route:
  ```ts
  const effectiveTool =
    e.button === 1 || spaceHeld.current || state.tool === 'pan' ? 'pan' : state.tool
  ```
- Update the synthetic cancel event in `handlePointerCancel`
  (`src/hooks/useCanvasEngine.ts:333`) to include `button: 0`.
- `e.preventDefault()` on pointerdown already suppresses default middle-click
  behavior; the canvas container is `overflow:hidden` and non-scrollable so
  browser autoscroll will not engage.

Target behavior: middle-button drag pans regardless of the active tool and does
not deselect or change `state.tool`. Spacebar + left-drag continues to pan
without deselecting (already works via `spaceHeld.current`; verify).

**F-4 Two-pointer pinch one-shot math — `src/hooks/useCanvasEngine.ts` move handler.**
Compute the next camera in a single step from the `pinch.startCamera` snapshot
(no reading `getState().camera` mid-frame):
```ts
const pinch = pinchRef.current
const startMidWorld = screenToWorld(pinch.startMid, pinch.startCamera)
const targetZoom = clampZoom(pinch.startCamera.zoom * (currentDistance / pinch.startDistance))
// Keep startMidWorld under the current midpoint: mid = (startMidWorld - camera) * targetZoom
const nextCamera: Camera = {
  x: startMidWorld.x - mid.x / targetZoom,
  y: startMidWorld.y - mid.y / targetZoom,
  zoom: targetZoom,
}
dispatch({ type: 'SET_CAMERA', camera: nextCamera })
```
This removes the feedback loop (zero jitter) and keeps the world point that was
under the starting midpoint pinned under the current midpoint while zooming by
the distance ratio.

**F-5 zoomTo center anchor — `src/hooks/useCameraControls.ts`.**
```ts
const zoomTo = useCallback((zoom: number) => {
  const vp = engine.getViewport()
  engine.zoomAtScreen(vp.width / 2, vp.height / 2, zoom)
}, [engine])
```

### 2.B Tools & State

**F-6 + F-7 Text editing lifecycle (reactivity + no-destroy + live value).**
This is a coordinated change across 5 files:

1. `src/types/document.ts` — add `editingTextId: string | null` to `UiState`.
2. `src/state/whiteboardReducer.ts` — add `editingTextId: null` to
   `INITIAL_STATE.ui`. (`SET_UI` already shallow-merges the patch, so
   `dispatch({ type:'SET_UI', patch:{ editingTextId } })` works with no
   reducer body change.)
3. `src/types/tools.ts` — change `editingText` from
   `{ shape: Shape & { type:'text' } } | null` to
   `{ shape: TextShape; value: string } | null` (import `TextShape`).
4. `src/domain/tools/textTool.ts` — on `onPointerDown`, set
   `ctx.transient.editingText = { shape: draft, value: '' }` (add the `value`
   field). The engine post-tool hook (F-7b) dispatches the UI flag, so the
   domain tool stays UI-agnostic.
5. `src/organisms/TextEditorOverlay.tsx`:
   - Mount gate reads **state**: `const editingId = state.ui.editingTextId`;
     `if (!editingId) return null`. Resolve the shape from
     `engine.transient.editingText?.shape` (drafts) or, failing that, from
     `state.shapes.find(s => s.id === editingId)` (re-edit existing).
   - `onChange` mirrors the live value into the transient so the engine can
     commit it: `if (engine.transient.editingText) engine.transient.editingText.value = e.target.value`
     alongside `setValue(e.target.value)`.
   - Keep `onBlur={commit}` and Enter→`commit`, Escape→`cancel` (already
     correct). `commit` calls `engine.commitTextEdit(shape, value)`.

**F-7a Engine commits in-flight edit on pointerDown — `src/hooks/useCanvasEngine.ts`.**
Replace the nulling block (RC-6) with an actual commit using the **live value**
mirrored by the textarea:
```ts
const ed = transientRef.current.editingText
if (ed) {
  transientRef.current.editingText = null
  dispatch({ type: 'SET_UI', patch: { editingTextId: null } })
  const exists = getState().shapes.some((s) => s.id === ed.shape.id)
  if (exists || ed.value.trim()) {
    commitTextEditRef.current(ed.shape, ed.value)
  }
}
```
To avoid a stale-closure / `react-hooks/exhaustive-deps` issue, store
`commitTextEdit` in a `useRef` (`commitTextEditRef`) updated each render and call
it through the ref, OR add `commitTextEdit` to `handlePointerDown`'s `useCallback`
deps. Empty **new** drafts (`!exists && !ed.value.trim()`) are discarded (no
empty text shape created). Empty **existing** edits commit `text:''` (reversible
via undo). `commitTextEdit` itself must guard against nullifying a brand-new
draft created by the tool handler that runs immediately after — only null
`editingText`/`editingTextId` when the id matches the shape being committed.

**F-7b Engine dispatches UI flag when a tool opens the editor —
`src/hooks/useCanvasEngine.ts`.**
After `controller.onPointerDown?.(evt, makeToolContext())`, detect a change and
dispatch:
```ts
const newEditingId = transientRef.current.editingText?.shape.id ?? null
if (newEditingId !== prevEditingIdRef.current) {
  dispatch({ type: 'SET_UI', patch: { editingTextId: newEditingId } })
}
prevEditingIdRef.current = newEditingId
```
(Use a `useRef` to track the previous id; add `dispatch` to deps.) This keeps
`textTool` (domain) decoupled from UI state while still making the overlay
reactive. For `handleDoubleClick`, replace the direct
`transientRef.current.editingText = {shape}` with a call to
`openTextEditor(hit.shape)` (already exposed on the engine,
`src/hooks/useCanvasEngine.ts:405-411`), and update `openTextEditor`/
`closeTextEditor`/`commitTextEdit` to also dispatch `SET_UI { editingTextId }`
(open → id, close/commit → null) and to initialize `value: shape.text`.

`prevEditingIdRef` must also be reset to `null` in `closeTextEditor`,
`commitTextEdit`, and `handlePointerCancel` (which clears `editingText`).

**F-8 UPDATE_SHAPES append — verify, no production change.** Add the regression
test listed in §3 (NEW-1) to lock `replaceByIds` upsert/append.

**F-9 Rotated resize local-bounds fix — `src/domain/tools/selectTool.ts`.**
In `resizePreview`, the rotated branch must adjust the shape's **local** bounds,
not the world AABB `b`:
```ts
if (shape.rotation !== 0) {
  const local: Bounds = { x: shape.x, y: shape.y, w: shape.w, h: shape.h }  // LOCAL frame
  const center = rectCenter(local)                                          // == rectCenter(b)
  const localPointer = rotatePoint(world, center, -shape.rotation)          // world → local
  const localBounds = adjustBounds(local, handle, localPointer)             // same frame now
  const resized: Shape = {
    ...shape,
    x: localBounds.x, y: localBounds.y,
    w: Math.max(MIN_RESIZE, localBounds.w),
    h: Math.max(MIN_RESIZE, localBounds.h),
    // rotation preserved via ...shape
  }
  return [resized]
}
```
`rectCenter(local)` equals `rectCenter(b)` (rotation is about the center, so the
AABB center == local center), so the pivot is unchanged. The non-rotated
single-shape branch (lines 96-104) and the multi-shape `scaleByBounds` path
(lines 108-109) are already correct and stay as-is.

**F-10 Select drag snapshot — verify, no change.** Confirmed `dragStartShapes`
is a `structuredClone` snapshot used every move frame.

**F-11 Stamps — verify, optional UX guard.** Coordinate math (RC-11) is correct;
verify `handleDrop` and `placeStampAtScreen` paths. Optional: in
`src/molecules/StampCard.tsx`, guard the post-click
`dispatch({type:'SET_UI', patch:{stampsOpen:false}})` so it only fires when the
mobile sheet was the source (e.g. let `StampLibrary.place` close the sheet on
mobile only), preventing the desktop floating panel from collapsing when a card
is clicked. Keep `placeStampAt` (`src/domain/tools/stampTool.ts`) unchanged.

**F-12 Magnetic snap — verify + test, no production change expected.** Confirm
the snap indicator renders during arrow/dimension draw and that bound connectors
follow shapes live (already wired per RC-12). Add the regression test in §3
(NEW-2) or extend `src/domain/algorithms/__tests__/magneticSnap.test.ts` with a
multi-shape move + connector live-rebind case.

### 2.C UI Chrome, Glassmorphism, Retina

**F-13 Retina grid blit — `src/domain/canvas/renderer.ts` and `src/domain/export/exportPng.ts`.**
Give `drawImage` an explicit destination size in user units (CSS px / viewBox
units) so the source maps 1:1 to device pixels:
```ts
// renderer.ts (inside the dpr transform)
ctx.drawImage(gridCache, 0, 0, viewport.width, viewport.height)
```
```ts
// exportPng.ts (inside the pixelScale transform)
ctx.drawImage(cache, 0, 0, viewBox.w, viewBox.h)
```
This makes the source backing pixels (`w*dpr × h*dpr`) map exactly to
`w*dpr × h*dpr` destination device pixels — crisp, no double scaling. The grid
cache itself is already rendered at dpr backing resolution
(`gridRenderer.ts:64-68`), so no change there.

**F-14 Overlay line-width — `src/domain/canvas/overlayRenderer.ts:115`.**
```ts
ctx.lineWidth = 1.5            // screen-space constant; remove `/ Math.min(1, camera.zoom)`
```
(The overlay transform is dpr-only, so lineWidth is already in CSS px.)

**F-15 Non-blocking overlay pointer-events isolation.** For each floating panel,
add `pointer-events-none` to the outer wrapper (and the glass-pill container)
and `pointer-events-auto` to each interactive element. Keep the existing
`inert={interacting}` (it disables focus/click during a captured gesture; with
pointer capture already routing events to the canvas, this is belt-and-suspenders).

Files:
- `src/organisms/TopBar.tsx`: `<header … className="… pointer-events-none">`,
  inner `glass-panel` → add `pointer-events-none`, and add `pointer-events-auto`
  to each `Tooltip`/`IconButton`/`ThemeSwitcher`/`ZoomControl`/`MoreMenu` trigger
  group.
- `src/organisms/ToolDock.tsx`: both the desktop rail and mobile bottom dock
  wrappers → `pointer-events-none`; `ToolbarGroup` button containers →
  `pointer-events-auto`.
- `src/organisms/PropertiesPanel.tsx`: desktop floating bar and the mobile "Tune"
  button wrapper → `pointer-events-none`; `PropertyBar` inner control row and
  the Tune `Button` → `pointer-events-auto`.
- `src/organisms/StampLibrary.tsx`: desktop `<aside>` and mobile button wrapper
  → `pointer-events-none`; the header `IconButton`, each `StampCard`, and the
  mobile toggle `IconButton` → `pointer-events-auto`.
- `src/organisms/MinimapRadar.tsx`: outer `glass-panel` div → `pointer-events-none`;
  the minimap `<canvas>` → `pointer-events-auto`.

Target behavior: clicks on glass padding/gaps fall through to the canvas so you
can start/continue drawing gestures that cross toolbar boundaries; buttons still
receive clicks. (Optional, out-of-scope nits in `MinimapRadar`: hard-coded
`dpr = 2` at line 34 and the click-to-pan camera math at line 75 ignoring zoom —
leave for now unless requested.)

---

## 3. File inventory

### Files to EDIT (19)

| # | File | One-line purpose |
|---|------|------------------|
| 1 | `src/types/tools.ts` | Add `button: number` to `PointerEvt`; change `editingText` to `{ shape: TextShape; value: string } \| null`. |
| 2 | `src/types/document.ts` | Add `editingTextId: string \| null` to `UiState`. |
| 3 | `src/hooks/usePointerEvents.ts` | Forward `e.button` into `toPointerEvt`. |
| 4 | `src/hooks/useCanvasEngine.ts` | Wheel split (F-1); middle-click pan (F-3); two-pointer pinch one-shot math (F-4); commit in-flight edit on pointerDown + UI flag dispatch on editor open/close (F-6/F-7); double-click uses `openTextEditor`. |
| 5 | `src/hooks/useCameraControls.ts` | `zoomTo` anchors at viewport center (F-5). |
| 6 | `src/domain/tools/panTool.ts` | Incremental drag deltas (update `dragStartPointer` each move) (F-2). |
| 7 | `src/domain/tools/textTool.ts` | Set `editingText = { shape, value: '' }` (F-6). |
| 8 | `src/domain/tools/selectTool.ts` | Rotated resize uses local bounds, not world AABB (F-9). |
| 9 | `src/state/whiteboardReducer.ts` | Add `editingTextId: null` to `INITIAL_STATE.ui` (UPDATE_SHAPES append already correct). |
| 10 | `src/organisms/TextEditorOverlay.tsx` | Mount on `state.ui.editingTextId`; mirror `onChange` value into transient (F-6). |
| 11 | `src/organisms/TopBar.tsx` | `pointer-events-none` wrapper + `pointer-events-auto` on interactive children (F-15). |
| 12 | `src/organisms/ToolDock.tsx` | Same pointer-events isolation (F-15). |
| 13 | `src/organisms/PropertiesPanel.tsx` | Same pointer-events isolation (F-15). |
| 14 | `src/organisms/StampLibrary.tsx` | Pointer-events isolation; mobile-only sheet dismiss on tap (F-15, F-11). |
| 15 | `src/molecules/StampCard.tsx` | Guard desktop panel collapse on click (F-11, optional). |
| 16 | `src/organisms/MinimapRadar.tsx` | `pointer-events-none` wrapper + `pointer-events-auto` on canvas (F-15). |
| 17 | `src/domain/canvas/renderer.ts` | `drawImage(gridCache, 0, 0, viewport.width, viewport.height)` (F-13). |
| 18 | `src/domain/export/exportPng.ts` | `drawImage(cache, 0, 0, viewBox.w, viewBox.h)` (F-13). |
| 19 | `src/domain/canvas/overlayRenderer.ts` | Selection outline `lineWidth = 1.5` constant (F-14). |

### Files to CREATE (2, tests only)

| # | File | One-line purpose |
|---|------|------------------|
| 20 | `src/domain/tools/__tests__/replaceByIds.test.ts` | Lock `replaceByIds` upsert/append: new id appended, existing replaced, order preserved (RC-8). |
| 21 | `src/domain/tools/__tests__/panTool.test.ts` | Lock incremental pan: total pan == total cursor displacement (zero drift), grab-to-pan sign (RC-2). |

### Verify-only (no production change expected)

- `src/domain/tools/stampTool.ts` (RC-11) — `placeStampAt` math correct.
- `src/domain/algorithms/magneticSnap.ts` (RC-12) — pipeline functional; extend
  `src/domain/algorithms/__tests__/magneticSnap.test.ts` with a multi-shape
  move + connector live-rebind case (optional, or fold into NEW-2).

---

## 4. Verification strategy

### 4.1 Commands (run from repo root, pnpm only)
```bash
pnpm lint
pnpm build
pnpm test
```
All must be green. `pnpm build` runs `tsc -b && vite build` (strict TS +
`verbatimModuleSyntax`). `pnpm lint` enforces `eslint-plugin-react-hooks` v7
rules — any new `useCallback`/`useEffect` deps (e.g. `commitTextEdit` used in
`handlePointerDown`, `engine` in `useCameraControls.zoomTo`) must be listed to
satisfy `react-hooks/exhaustive-deps`.

### 4.2 Manual QA checklist

**Navigation**
- [ ] Trackpad two-finger swipe right/down → canvas content moves right/down
      (follows fingers); no zoom change.
- [ ] Trackpad pinch / Ctrl+Wheel / Cmd+Wheel → zoom anchored at the cursor;
      world point under the cursor stays under the cursor.
- [ ] Mouse wheel (no modifier) → pans (content follows wheel direction).
- [ ] Middle mouse button drag → pans regardless of active tool; releasing
      returns to the previously active tool (tool not deselected).
- [ ] Spacebar held + left-drag → pans; releasing Spacebar / pointer does not
      change the active tool.
- [ ] Pan reversal: drag right, then left — content immediately follows
      direction change (no overshoot, no "inverted" feel).
- [ ] Zoom buttons / `zoomTo` → zoom centered on viewport, not top-left.
- [ ] Two-finger touch pinch on a touch device → smooth zoom about the
      midpoint (no jitter).

**Text tool & in-canvas editing**
- [ ] Text tool: click empty canvas → `TextEditorOverlay` mounts at the clicked
      world→screen position with autofocus.
- [ ] Type text, press Enter → text shape committed and rendered (new id
      appended to `state.shapes`).
- [ ] Type text, click elsewhere on canvas → in-flight text is committed (not
      lost) before the new gesture starts.
- [ ] Type text, press Escape → editor closes, empty draft discarded (no empty
      shape), non-empty existing edit becomes empty (undo-able).
- [ ] Select tool: double-click an existing text shape → editor reopens with
      the existing text; edit commits on blur/Enter.
- [ ] Pan/zoom while editing → the editor rect tracks the shape bbox (already
      derived in render from camera).

**Selection transform**
- [ ] Drag a shape → it follows the cursor 1:1 with no exponential jump.
- [ ] Drag a handle on an axis-aligned rect → resizes correctly, opposite edge
      fixed.
- [ ] Rotate a rect, then drag a corner/edge handle → resizes accurately along
      the rect's local axes (no AABB blow-up, no skew).
- [ ] Multi-select move + resize → all shapes scale together from the
      selection bounds; connectors to non-selected shapes stay attached.

**Stamps**
- [ ] Desktop: drag a stamp card onto the canvas → stamp placed at the drop
      point in world coords (centered on cursor).
- [ ] Mobile: tap a stamp card → stamp placed at the canvas viewport center
      (world coords).
- [ ] Clicking a stamp card on desktop does not collapse the floating panel
      (optional guard).

**Magnetic connectors**
- [ ] Draw an arrow ending near a rect's edge → endpoint snaps to the
      connection point; green snap indicator shows.
- [ ] Move the rect → a bound arrow's endpoint follows the rect's edge in real
      time during the drag and after commit.
- [ ] Same for dimension lines (both endpoints bindable).
- [ ] Rotated rect: bound arrow endpoint tracks the rotated connection point.

**UI chrome / pointer-events / mobile**
- [ ] Click on the TopBar pill padding (between buttons) → event falls through
      to canvas (starts marquee/select, no swallowed click).
- [ ] Click on ToolDock rail padding / mobile dock padding → passes through.
- [ ] Start a marquee on the canvas, drag across a floating toolbar → gesture
      continues (pointer capture + `pointer-events-none`).
- [ ] Mobile: bottom docks do not block drawing; safe-area inset respected at
      top/bottom.
- [ ] Sheets (Properties, Stamps) open/close cleanly; drawing area unaffected.

**Retina / export**
- [ ] On a 2× display (or browser zoom 200%) → grid is crisp and aligned to
      shape edges (not clipped to top-left quadrant, not blurry).
- [ ] Selection dashed outline is a constant ~1.5 CSS px at all zoom levels.
- [ ] Export PNG/WebP with grid → grid fills the export, crisp, no watermark.
- [ ] Export SVG → opens in Figma/Illustrator with correct geometry and theme
      background.

---

## 5. Guardrails

- **No backend, no new deps.** All fixes use existing APIs (`screenToWorld`,
  `zoomAtPoint`, `replaceByIds`, `rebindConnectors`, Radix, Tailwind v4).
- **Domain stays framework-agnostic.** `src/domain/**` changes (panTool,
  textTool, selectTool, renderer, exportPng, overlayRenderer) must not import
  React or reference DOM types beyond what they already do (`HTMLCanvasElement`
  in renderer/gridRenderer is pre-existing and acceptable). The UI reactivity
  flag (`editingTextId`) lives in `UiState` and is dispatched by the **engine
  hook**, not by domain tools.
- **Strict TS + `verbatimModuleSyntax`.** All new type imports use
  `import type`. Adding fields to `PointerEvt`, `MutableTransient`, `UiState`
  requires updating every literal that constructs them
  (`useCanvasEngine.createTransient`, `handlePointerCancel` synthetic event,
  `INITIAL_STATE.ui`) or `tsc -b` will fail.
- **`eslint-plugin-react-hooks` v7.** Any new dependency used inside an
  existing `useCallback`/`useEffect` (e.g. `commitTextEdit` inside
  `handlePointerDown`, `engine` inside `useCameraControls.zoomTo`) must be
  added to the dep array. Use a `useRef`-stored helper for `commitTextEdit` if
  adding it to `handlePointerDown` deps would cause an unstable identity loop.
- **Preserve green tests.** Do not change behavior tested by existing tests
  unless the test legitimately conflicts with a fix. The
  `replaceByIds`/`panTool` changes are additive (new tests). `rebindConnectors`
  tests stay valid.
- **Minimal edits.** Use the `edit` tool for precise replacements only; do not
  rewrite whole files. No folder restructuring, no scaffolding.
- **Circuit breaker.** If the same lint/build/test failure persists after 3
  fix attempts, stop and report the exact error + hypothesis rather than
  guessing further.

---

## 6. Notes

- **Pre-existing flaky test (out of scope):**
  `src/domain/algorithms/__tests__/doodleRecognition.test.ts` >
  "recognizes a wobbly box as a rectangle" uses `rectPoints(..., jitter=2)` which
  calls unseeded `Math.random()`. It fails ~1 in 3 runs independent of any
  change here. Do **not** attribute a failure here to this fix. (Optional
  follow-up: seed a PRNG in that test, but that is outside this plan's scope.)
- **`inert` attribute:** React 19 supports `inert` natively as a boolean prop;
  the codebase already uses it and `pnpm build` is green, so no type changes are
  needed for continued use.
- **Grab-to-pan sign convention:** `-dx/zoom` is correct for the "content
  follows cursor" convention used by Figma/Excalidraw/Miro (and matches the
  report's "dragging right/down must pull the world right/down"). Do **not**
  flip the sign during implementation; the perceived inversion is the
  cumulative-delta bug (RC-2), fixed by incremental deltas (F-2).
