export interface RenderLoop {
  start(): void
  stop(): void
  /** Mark the next frame dirty; the loop redraws once per rAF when dirty. */
  request(): void
  isRunning(): boolean
}

/**
 * requestAnimationFrame loop with a dirty flag. If nothing requested a frame
 * the loop idles (no redraws, battery friendly).
 */
export function createRenderLoop(render: () => void): RenderLoop {
  let rafId = 0
  let running = false
  let dirty = false

  const tick = () => {
    if (dirty) {
      dirty = false
      render()
    }
    rafId = requestAnimationFrame(tick)
  }

  return {
    start() {
      if (running) return
      running = true
      dirty = true
      rafId = requestAnimationFrame(tick)
    },
    stop() {
      running = false
      cancelAnimationFrame(rafId)
    },
    request() {
      dirty = true
    },
    isRunning() {
      return running
    },
  }
}