import * as React from 'react'
import { createRoot as createLegacyRoot, flushSync } from '@react-three/fiber/legacy'
import { createRoot as createWebGPURoot, useThree, type RootState } from '@react-three/fiber'
import { WebGLRenderer, WebGLRenderTarget, type RenderTarget } from 'three'
import { WebGPURenderer, RenderTarget as WebGPURenderTarget } from 'three/webgpu'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Fisheye } from '../../src/core/Portal/Fisheye/Fisheye'

const platform = vi.hoisted(() => ({ webgpu: false }))
vi.mock('#drei-platform', async () => {
  const { WebGLCubeRenderTarget } = await import('three')
  const { CubeRenderTarget } = await import('three/webgpu')
  return {
    CubeRenderTarget: function (...args: ConstructorParameters<typeof CubeRenderTarget>) {
      return platform.webgpu ? new CubeRenderTarget(...args) : new WebGLCubeRenderTarget(...args)
    },
  }
})

const SIZE = 64
const nativeWebGPU = (import.meta as { env?: Record<string, string | undefined> }).env?.DREI_STRICT_GPU === '1'

describe.each(['WebGLRenderer', 'WebGPURenderer'] as const)('Fisheye, %s', (rendererType) => {
  let canvas: HTMLCanvasElement
  let renderer: WebGLRenderer | WebGPURenderer
  let root: ReturnType<typeof createLegacyRoot>
  let outer: RenderTarget
  let state: RootState
  let portal: RootState

  beforeEach(async () => {
    canvas = document.createElement('canvas')
    document.body.appendChild(canvas)
    const config = { frameloop: 'never' as const, size: { width: SIZE, height: SIZE, top: 0, left: 0 } }
    platform.webgpu = rendererType === 'WebGPURenderer'
    if (rendererType === 'WebGLRenderer') {
      renderer = new WebGLRenderer({ canvas })
      root = createLegacyRoot(canvas)
      await root.configure({ ...config, gl: renderer })
      outer = new WebGLRenderTarget(SIZE, SIZE)
    } else {
      renderer = new WebGPURenderer({ canvas, forceWebGL: !nativeWebGPU })
      await renderer.init()
      if (nativeWebGPU) expect(renderer.backend.isWebGPUBackend).toBe(true)
      root = createWebGPURoot(canvas) as unknown as typeof root
      await root.configure({ ...config, renderer } as any)
      outer = new WebGPURenderTarget(SIZE, SIZE)
    }
  })

  afterEach(() => {
    renderer?.setRenderTarget(null)
    root?.unmount()
    outer?.dispose()
    renderer?.dispose()
    canvas?.remove()
  })

  function CaptureRoot() {
    state = useThree()
    return null
  }
  function CapturePortal() {
    portal = useThree()
    return null
  }

  function mount(zoom: number, key = 'fisheye') {
    flushSync(() =>
      root.render(
        <>
          <CaptureRoot />
          <color attach="background" args={['blue']} />
          <Fisheye key={key} resolution={32} zoom={zoom}>
            <color attach="background" args={['red']} />
            <CapturePortal />
          </Fisheye>
        </>
      )
    )
  }

  async function renderPixel() {
    renderer.setRenderTarget(outer as WebGLRenderTarget)
    state.advance(performance.now())
    if (renderer instanceof WebGLRenderer) {
      const pixel = new Uint8Array(4)
      renderer.readRenderTargetPixels(outer as WebGLRenderTarget, SIZE / 2, SIZE / 2, 1, 1, pixel)
      return Array.from(pixel)
    }
    return Array.from(await renderer.readRenderTargetPixelsAsync(outer, SIZE / 2, SIZE / 2, 1, 1))
  }

  test('projects cube-scene background pixels rather than the outer scene background', async () => {
    mount(0)
    const pixel = await renderPixel()
    expect(pixel[0]).toBeGreaterThan(200)
    expect(pixel[2]).toBeLessThan(10)
  })

  function rayDirection() {
    portal.events.compute!({ offsetX: 44, offsetY: 32 } as PointerEvent, portal, state)
    return portal.raycaster.ray.direction.clone()
  }

  test('pointer ray follows zoom changes without remounting', async () => {
    mount(0)
    await renderPixel()
    const initial = rayDirection()
    mount(1)
    await renderPixel()
    const updated = rayDirection()
    mount(1, 'fresh')
    await renderPixel()
    const fresh = rayDirection()
    expect(initial.distanceTo(fresh)).toBeGreaterThan(0.1)
    expect(updated.distanceTo(fresh)).toBeLessThan(0.001)
  })
})
