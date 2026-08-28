import { useCallback, useEffect, useMemo, useRef } from 'react'
import type {
  PointerEvent as ReactPointerEvent,
  DragEvent as ReactDragEvent,
} from 'react'
import type { Action } from '../types/actions'
import type { Camera, DocumentState, Viewport } from '../types/document'
import type { StampKind, TextShape } from '../types/shapes'
import type { MutableTransient, ToolContext } from '../types/tools'
import { createRenderLoop, type RenderLoop } from '../domain/canvas/renderLoop'
import { renderScene } from '../domain/canvas/renderer'
import { gridCacheKey, renderGridCache } from '../domain/canvas/gridRenderer'
import { readViewport, resizeCanvasToViewport, watchDpr } from '../domain/canvas/viewport'
import { clampZoom, resetCamera } from '../domain/canvas/camera'
import { screenToWorld, worldToScreen } from '../lib/transform'
import { getTheme } from '../domain/themes/themes'
import { getTool } from '../domain/tools/toolRegistry'
import { placeStampAt } from '../domain/tools/stampTool'
import { hitShapeAtPoint } from '../domain/algorithms/hitTest'
import { HANDLE_CURSORS } from '../domain/algorithms/transformHandles'
import { isText } from '../lib/classify'
import { measureText, wrapLines } from '../domain/shapes/textLayout'
import { animateCamera, type CameraAnimation } from '../domain/presentation/presenter'
import { frameCamera } from '../domain/presentation/frames'
import { unionBoundsMany } from '../lib/geometry'
import { bboxOf } from '../domain/shapes/shapeGeometry'
import { offsetInCanvas, toPointerEvt } from './usePointerEvents'

export interface EngineDeps {
  getState(): DocumentState
  dispatch(action: Action): void
}

export interface CanvasEngine {
  getState(): DocumentState
  dispatch(action: Action): void
  transient: MutableTransient
  spaceHeld: { current: boolean }
  setSpaceHeld(held: boolean): void
  getViewport(): Viewport
  requestRender(): void
  syncViewport(): void
  registerCanvas(canvas: HTMLCanvasElement | null): void
  handlePointerDown(e: ReactPointerEvent<HTMLCanvasElement>): void
  handlePointerMove(e: ReactPointerEvent<HTMLCanvasElement>): void
  handlePointerUp(e: ReactPointerEvent<HTMLCanvasElement>): void
  handlePointerCancel(): void
  handleDoubleClick(e: ReactPointerEvent<HTMLCanvasElement>): void
  handleDragOver(e: ReactDragEvent<HTMLCanvasElement>): void
  handleDrop(e: ReactDragEvent<HTMLCanvasElement>): void
  zoomBy(factor: number, screenX?: number, screenY?: number): void
  zoomAtScreen(screenX: number, screenY: number, zoom: number): void
  fitContent(): void
  resetView(): void
  openTextEditor(shape: TextShape): void
  closeTextEditor(): void
  /** Mirror the live textarea value onto the transient editor (called on change). */
  mirrorEditingTextValue(value: string): void
  commitTextEdit(shape: TextShape, text: string): void
  placeStampAtScreen(kind: StampKind, screenX: number, screenY: number, scale?: number): void
  presentTo(index: number): void
  stop(): void
}

function createTransient(): MutableTransient {
  return {
    mode: 'idle',
    preview: null,
    startWorld: null,
    currentWorld: null,
    dragStartPointer: null,
    dragStartShapes: null,
    dragStartBounds: null,
    handle: null,
    marquee: null,
    lassoPts: null,
    snapPoint: null,
    freehandPts: null,
    hoveredHandle: null,
    hoveredShapeId: null,
    editingText: null,
    session: null,
  }
}

/** Core engine: owns the rAF render loop, transient interaction state, and pointer routing. */
export function useCanvasEngine({ getState, dispatch }: EngineDeps): CanvasEngine {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const viewportRef = useRef<Viewport>({ width: 800, height: 600, dpr: 1 })
  const transientRef = useRef<MutableTransient>(createTransient())
  const spaceHeld = useRef(false)
  const activePointers = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<{ startDistance: number; startCamera: Camera; startMid: { x: number; y: number } } | null>(null)
  const gridCacheRef = useRef<{ key: string; canvas: HTMLCanvasElement | null }>({ key: '', canvas: null })
  const animationRef = useRef<CameraAnimation | null>(null)
  /** Latest commitTextEdit, callable from early handlers without stale closures. */
  const commitTextEditRef = useRef<(shape: TextShape, text: string) => void>(() => {})
  /** Previously dispatched editingTextId, to avoid redundant SET_UI dispatches. */
  const prevEditingIdRef = useRef<string | null>(null)

  const render = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const state = getState()
    const viewport = viewportRef.current
    const theme = getTheme(state.theme)

    const cache = gridCacheRef.current
    const key = gridCacheKey({ theme, grid: state.grid, camera: state.camera, viewport })
    if (key !== cache.key) {
      gridCacheRef.current = {
        key,
        canvas: renderGridCache({ theme, grid: state.grid, camera: state.camera, viewport }),
      }
    }

    const t = transientRef.current
    renderScene({
      ctx,
      theme,
      grid: state.grid,
      camera: state.camera,
      viewport,
      shapes: t.preview ? t.preview.shapes : state.shapes,
      frames: state.frames,
      selectedIds: t.preview ? t.preview.select : state.selectedIds,
      transient: t,
      tool: state.tool,
      gridCache: state.grid.visible ? gridCacheRef.current.canvas : null,
      presentFrameId: state.presenting ? (state.frames[state.presentIndex]?.id ?? null) : null,
    })
  }, [getState])

  const loopRef = useRef<RenderLoop | null>(null)

  // Create the render loop once the render callback is stable; if a canvas is
  // already registered, start the loop immediately so the first frame draws.
  useEffect(() => {
    loopRef.current = createRenderLoop(render)
    if (canvasRef.current) {
      loopRef.current.start()
      render()
    }
    return () => {
      loopRef.current?.stop()
      loopRef.current = null
    }
  }, [render])

  const requestRender = useCallback(() => {
    loopRef.current?.request()
  }, [])

  const makeToolContext = useCallback((): ToolContext => {
    return {
      getState,
      getShapes: () => getState().shapes,
      getCamera: () => getState().camera,
      getViewport: () => viewportRef.current,
      getStyle: () => getState().currentStyle,
      dispatch,
      replaceShapes: (shapes, opts) => {
        dispatch({
          type: 'UPDATE_SHAPES',
          shapes,
          select: opts?.select,
          history: opts?.history,
        })
      },
      transient: transientRef.current,
      requestRender,
      screenToWorld: (p) => screenToWorld(p, getState().camera),
      worldToScreen: (p) => worldToScreen(p, getState().camera),
    }
  }, [dispatch, getState, requestRender])

  const updateCursor = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const state = getState()
    const t = transientRef.current
    let cursor: string
    if (spaceHeld.current) {
      cursor = 'grab'
    } else if (state.tool === 'select') {
      if (t.hoveredHandle) cursor = HANDLE_CURSORS[t.hoveredHandle]
      else if (t.hoveredShapeId && t.mode === 'idle') cursor = 'move'
      else cursor = 'default'
    } else {
      cursor = getTool(state.tool).cursor
    }
    canvas.style.cursor = cursor
  }, [getState])

  const syncViewport = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas?.parentElement) return
    viewportRef.current = readViewport(canvas.parentElement)
    resizeCanvasToViewport(canvas, viewportRef.current)
    requestRender()
  }, [requestRender])

  const registerCanvas = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      canvasRef.current = canvas
      if (canvas) {
        syncViewport()
        loopRef.current?.start()
        requestRender()
      }
    },
    [requestRender, syncViewport],
  )

  // Native wheel (non-passive) + DPR watcher + teardown.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const camera = getState().camera
      if (e.ctrlKey || e.metaKey) {
        // Pinch-to-zoom (trackpad), Ctrl+Wheel, Cmd+Wheel → zoom anchored at pointer.
        // Exponential factor keeps fine trackpad pinches smooth (deltas vary 1..100+).
        const factor = Math.exp(-e.deltaY * 0.0015)
        const point = screenToWorld({ x, y }, camera)
        dispatch({ type: 'ZOOM_AT', point, zoom: clampZoom(camera.zoom * factor) })
      } else {
        // Two-finger swipe / standard mouse wheel → pan (content follows fingers).
        const zoom = camera.zoom
        dispatch({ type: 'PAN_BY', dx: -e.deltaX / zoom, dy: -e.deltaY / zoom })
      }
      requestRender()
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    const unsubscribeDpr = watchDpr(() => syncViewport())
    return () => {
      canvas.removeEventListener('wheel', onWheel)
      unsubscribeDpr()
      animationRef.current?.cancel()
      loopRef.current?.stop()
    }
  }, [dispatch, getState, requestRender, syncViewport])

  const beginPinch = useCallback(() => {
    const pointers = [...activePointers.current.values()]
    if (pointers.length < 2) return false
    const [a, b] = pointers
    const startDistance = Math.hypot(b.x - a.x, b.y - a.y) || 1
    pinchRef.current = {
      startDistance,
      startCamera: getState().camera,
      startMid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    }
    return true
  }, [getState])

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      e.preventDefault()
      const canvas = canvasRef.current
      canvas?.setPointerCapture(e.pointerId)
      const pt = offsetInCanvas(e)
      activePointers.current.set(e.pointerId, pt)

      if (activePointers.current.size === 2) {
        beginPinch()
        return
      }
      if (activePointers.current.size > 2) return

      // Commit any in-flight text edit before starting a new gesture.
      const ed = transientRef.current.editingText
      if (ed) {
        const exists = getState().shapes.some((s) => s.id === ed.shape.id)
        if (exists || ed.value.trim()) {
          commitTextEditRef.current(ed.shape, ed.value)
        } else {
          // Empty brand-new draft: discard (no empty text shape created).
          transientRef.current.editingText = null
          prevEditingIdRef.current = null
          dispatch({ type: 'SET_UI', patch: { editingTextId: null } })
        }
      }

      const state = getState()
      const effectiveTool =
        e.button === 1 || spaceHeld.current || state.tool === 'pan' ? 'pan' : state.tool
      const controller = getTool(effectiveTool)
      const evt = toPointerEvt(e, 'down', pt)
      controller.onPointerDown?.(evt, makeToolContext())

      // Make the TextEditorOverlay reactive: mirror the transient editor onto
      // reducer state whenever a tool opened/closed it (F-7b).
      const newEditingId = transientRef.current.editingText?.shape.id ?? null
      if (newEditingId !== prevEditingIdRef.current) {
        dispatch({ type: 'SET_UI', patch: { editingTextId: newEditingId } })
      }
      prevEditingIdRef.current = newEditingId

      updateCursor()
      requestRender()
    },
    [beginPinch, dispatch, getState, makeToolContext, requestRender, updateCursor],
  )

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const pt = offsetInCanvas(e)
      if (activePointers.current.has(e.pointerId)) {
        activePointers.current.set(e.pointerId, pt)
      }

      if (activePointers.current.size >= 2 && pinchRef.current) {
        const pointers = [...activePointers.current.values()]
        const [a, b] = pointers
        const currentDistance = Math.hypot(b.x - a.x, b.y - a.y) || 1
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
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
        requestRender()
        return
      }

      const state = getState()
      const controller = getTool(state.tool)
      const evt = toPointerEvt(e, 'move', pt)
      controller.onPointerMove?.(evt, makeToolContext())
      updateCursor()
      requestRender()
    },
    [dispatch, getState, makeToolContext, requestRender, updateCursor],
  )

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const pt = offsetInCanvas(e)
      activePointers.current.delete(e.pointerId)
      if (activePointers.current.size < 2) pinchRef.current = null
      if (activePointers.current.size === 0) {
        const state = getState()
        const controller = getTool(state.tool)
        const evt = toPointerEvt(e, 'up', pt)
        controller.onPointerUp?.(evt, makeToolContext())
        updateCursor()
        requestRender()
      }
    },
    [getState, makeToolContext, requestRender, updateCursor],
  )

  const handlePointerCancel = useCallback(() => {
    activePointers.current.clear()
    pinchRef.current = null
    if (transientRef.current.editingText) {
      transientRef.current.editingText = null
      prevEditingIdRef.current = null
      dispatch({ type: 'SET_UI', patch: { editingTextId: null } })
    }
    const state = getState()
    const controller = getTool(state.tool)
    controller.onPointerCancel?.(
      { id: 0, kind: 'cancel', x: 0, y: 0, button: 0, buttons: 0, shift: false, alt: false, ctrl: false, meta: false },
      makeToolContext(),
    )
    updateCursor()
    requestRender()
  }, [dispatch, getState, makeToolContext, requestRender, updateCursor])

  const handleDragOver = useCallback((e: ReactDragEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }, [])

  const handleDrop = useCallback(
    (e: ReactDragEvent<HTMLCanvasElement>) => {
      e.preventDefault()
      const kind = e.dataTransfer.getData('application/x-blueprint-stamp') as StampKind
      if (!kind) return
      const world = screenToWorld(offsetInCanvas(e), getState().camera)
      placeStampAt(kind, world, makeToolContext())
      requestRender()
    },
    [getState, makeToolContext, requestRender],
  )

  const zoomBy = useCallback(
    (factor: number, screenX?: number, screenY?: number) => {
      const vp = viewportRef.current
      const x = screenX ?? vp.width / 2
      const y = screenY ?? vp.height / 2
      const camera = getState().camera
      dispatch({ type: 'ZOOM_AT', point: screenToWorld({ x, y }, camera), zoom: clampZoom(camera.zoom * factor) })
      requestRender()
    },
    [dispatch, getState, requestRender],
  )

  const zoomAtScreen = useCallback(
    (screenX: number, screenY: number, zoom: number) => {
      const camera = getState().camera
      dispatch({ type: 'ZOOM_AT', point: screenToWorld({ x: screenX, y: screenY }, camera), zoom: clampZoom(zoom) })
      requestRender()
    },
    [dispatch, getState, requestRender],
  )

  const fitContent = useCallback(() => {
    const bounds = unionBoundsMany(getState().shapes.map((s) => bboxOf(s)))
    if (!bounds) {
      dispatch({ type: 'SET_CAMERA', camera: resetCamera(1) })
    } else {
      dispatch({ type: 'FIT_CONTENT', viewport: viewportRef.current })
    }
    requestRender()
  }, [dispatch, getState, requestRender])

  const resetView = useCallback(() => {
    dispatch({ type: 'RESET_VIEW' })
    requestRender()
  }, [dispatch, requestRender])

  const openTextEditor = useCallback(
    (shape: TextShape) => {
      transientRef.current.editingText = { shape, value: shape.text }
      prevEditingIdRef.current = shape.id
      dispatch({ type: 'SET_UI', patch: { editingTextId: shape.id } })
      requestRender()
    },
    [dispatch, requestRender],
  )

  const closeTextEditor = useCallback(() => {
    transientRef.current.editingText = null
    prevEditingIdRef.current = null
    dispatch({ type: 'SET_UI', patch: { editingTextId: null } })
    requestRender()
  }, [dispatch, requestRender])

  const mirrorEditingTextValue = useCallback((value: string) => {
    const ed = transientRef.current.editingText
    if (ed) ed.value = value
  }, [])

  const handleDoubleClick = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const world = screenToWorld(offsetInCanvas(e), getState().camera)
      const hit = hitShapeAtPoint(getState().shapes, world, 6)
      if (hit && isText(hit.shape)) {
        openTextEditor(hit.shape)
      }
    },
    [getState, openTextEditor],
  )

  const placeStampAtScreen = useCallback(
    (kind: StampKind, screenX: number, screenY: number, scale?: number) => {
      const world = screenToWorld({ x: screenX, y: screenY }, getState().camera)
      placeStampAt(kind, world, makeToolContext(), scale ? { scale } : {})
      requestRender()
    },
    [getState, makeToolContext, requestRender],
  )

  const commitTextEdit = useCallback(
    (shape: TextShape, text: string) => {
      // Guard: only act on the shape currently open in the transient editor.
      // A new draft may have been created by a later gesture (F-7a commit +
      // tool handler), and a trailing blur/Enter must not clobber it.
      const current = transientRef.current.editingText
      if (!current || current.shape.id !== shape.id) return
      const ctx = canvasRef.current?.getContext('2d') ?? null
      const measured = measureText(ctx, text, shape.fontSize)
      const maxWidth = Math.max(40, measured.width)
      const lines = wrapLines(ctx, text, maxWidth, shape.fontSize)
      const updated: TextShape = {
        ...shape,
        text,
        w: maxWidth,
        h: Math.max(measured.height, lines.length * shape.fontSize * 1.25),
      }
      transientRef.current.editingText = null
      prevEditingIdRef.current = null
      dispatch({ type: 'SET_UI', patch: { editingTextId: null } })
      dispatch({ type: 'UPDATE_SHAPES', shapes: [updated], select: [shape.id], history: true })
      requestRender()
    },
    [dispatch, requestRender],
  )

  // Keep the ref in sync so early handlers (handlePointerDown) can commit the
  // in-flight edit without a stale closure (F-7a).
  useEffect(() => {
    commitTextEditRef.current = commitTextEdit
  }, [commitTextEdit])

  const presentTo = useCallback(
    (index: number) => {
      const state = getState()
      const frame = state.frames[index]
      if (!frame) return
      const target = frameCamera(frame, viewportRef.current)
      animationRef.current?.cancel()
      animationRef.current = animateCamera(state.camera, target, (camera) => {
        dispatch({ type: 'SET_CAMERA', camera })
        requestRender()
      })
      animationRef.current.done.then(() => {
        dispatch({ type: 'SET_PRESENT_INDEX', index })
      })
    },
    [dispatch, getState, requestRender],
  )

  const setSpaceHeld = useCallback((held: boolean) => {
    spaceHeld.current = held
  }, [])

  const stop = useCallback(() => {
    animationRef.current?.cancel()
    loopRef.current?.stop()
  }, [])

  const engine = useMemo<CanvasEngine>(
    () => ({
      getState,
      dispatch,
      get transient() {
        return transientRef.current
      },
      spaceHeld,
      setSpaceHeld,
      getViewport: () => viewportRef.current,
      requestRender,
      syncViewport,
      registerCanvas,
      handlePointerDown,
      handlePointerMove,
      handlePointerUp,
      handlePointerCancel,
      handleDoubleClick,
      handleDragOver,
      handleDrop,
      zoomBy,
      zoomAtScreen,
      fitContent,
      resetView,
      openTextEditor,
      closeTextEditor,
      mirrorEditingTextValue,
      commitTextEdit,
      placeStampAtScreen,
      presentTo,
      stop,
    }),
    [
      getState,
      dispatch,
      requestRender,
      syncViewport,
      registerCanvas,
      handlePointerDown,
      handlePointerMove,
      handlePointerUp,
      handlePointerCancel,
      handleDoubleClick,
      handleDragOver,
      handleDrop,
      zoomBy,
      zoomAtScreen,
      fitContent,
      resetView,
      openTextEditor,
      closeTextEditor,
      mirrorEditingTextValue,
      commitTextEdit,
      placeStampAtScreen,
      presentTo,
      setSpaceHeld,
      stop,
    ],
  )

  return engine
}