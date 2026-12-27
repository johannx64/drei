import * as React from 'react'
import { createRoot, flushSync } from '@react-three/fiber/legacy'
import { createRoot as createWebGPURoot } from '@react-three/fiber'
import { WebGLRenderer } from 'three'
import { WebGPURenderer } from 'three/webgpu'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  QuadraticBezierLine,
  type QuadraticBezierLineRef,
} from '../../src/core/Geometry/QuadraticBezierLine/QuadraticBezierLine'
import { Line as WebGPULine } from '../../src/webgpu/Geometry/Line/Line'
import type { LineProps } from '../../src/legacy/Geometry/Line/Line'

const start = [0, 0, 0] as const
const end = [2, 0, 0] as const
const mid = [1, 1, 0] as const

describe.each(['WebGLRenderer', 'WebGPURenderer'] as const)('QuadraticBezierLine, %s', (rendererType) => {
  let canvas: HTMLCanvasElement
  let renderer: WebGLRenderer | WebGPURenderer
  let root: ReturnType<typeof createRoot>
  let line: React.RefObject<QuadraticBezierLineRef | null>

  beforeEach(async () => {
    canvas = document.createElement('canvas')
    document.body.appendChild(canvas)
    const config = { frameloop: 'never' as const, size: { width: 100, height: 100, top: 0, left: 0 } }
    if (rendererType === 'WebGLRenderer') {
      renderer = new WebGLRenderer({ canvas })
      root = createRoot(canvas)
      await root.configure({ ...config, gl: renderer })
    } else {
      renderer = new WebGPURenderer({ canvas, forceWebGL: true })
      await renderer.init()
      root = createWebGPURoot(canvas)
      await root.configure({ ...config, renderer })
    }
    line = React.createRef<QuadraticBezierLineRef>()
  })

  afterEach(() => {
    root?.unmount()
    renderer?.dispose()
    canvas?.remove()
  })

  function render(segments?: number) {
    flushSync(() =>
      root.render(
        <QuadraticBezierLine
          ref={line}
          start={[...start]}
          end={[...end]}
          mid={[...mid]}
          segments={segments}
          LineComponent={rendererType === 'WebGPURenderer' ? (WebGPULine as React.ComponentType<LineProps>) : undefined}
        />
      )
    )
  }

  function updateAndCheck(segments: number) {
    const geometry = line.current!.geometry
    expect(geometry.instanceCount).toBe(segments)
    line.current!.setPoints([0, 0, 0], [4, 0, 0], [2, 2, 0])
    expect(geometry.instanceCount).toBe(segments)
    const last = geometry.getAttribute('instanceEnd')
    expect(last.getX(segments - 1)).toBe(4)
    expect(last.getY(segments - 1)).toBe(0)
  }

  test('imperative setPoints retains the configured segment count', () => {
    render(4)
    updateAndCheck(4)
  })

  test('imperative setPoints uses the latest segment prop after rerender', () => {
    render(4)
    render(7)
    updateAndCheck(7)
  })

  test('imperative setPoints retains the default segment count', () => {
    render()
    updateAndCheck(20)
  })
})
