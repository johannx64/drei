import * as React from 'react'
import { useThree } from '@react-three/fiber/extension'

/**
 * Automatically adjusts DPR based on the performance system.
 * Connects to R3F's built-in performance monitoring.
 *
 * @param pixelated - Apply pixelated image rendering when scaling down
 *
 * @example
 * ```jsx
 * <Canvas><AdaptiveDpr pixelated /></Canvas>
 * ```
 */
export function AdaptiveDpr({ pixelated }: { pixelated?: boolean }) {
  const renderer = useThree((state) => state.renderer)
  const get = useThree((state) => state.get)
  const current = useThree((state) => state.performance.current)
  const initialDpr = useThree((state) => state.viewport.initialDpr)
  const setDpr = useThree((state) => state.setDpr)
  // Restore initial pixelratio on unmount
  React.useEffect(() => {
    return () => {
      const { internal, viewport, setDpr } = get()
      if (internal.active) setDpr(viewport.initialDpr)
    }
  }, [])
  // Set adaptive pixelratio
  React.useEffect(() => {
    setDpr(current * initialDpr)
  }, [current])
  // The optional filter follows the prop independently of DPR, and restores the previous style.
  const domElement = renderer.domElement
  React.useEffect(() => {
    if (!pixelated || !domElement) return
    const previous = domElement.style.imageRendering
    domElement.style.imageRendering = current === 1 ? 'auto' : 'pixelated'
    return () => {
      domElement.style.imageRendering = previous
    }
  }, [current, pixelated, domElement])
  return null
}
