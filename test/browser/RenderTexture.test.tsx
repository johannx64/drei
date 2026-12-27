import * as React from 'react'
import { createRoot as createLegacyRoot, flushSync } from '@react-three/fiber/legacy'
import { createRoot as createWebGPURoot, useThree, type RootState } from '@react-three/fiber'
import { DataUtils, WebGLRenderer, WebGLRenderTarget, type RenderTarget, type Texture } from 'three'
import { WebGPURenderer, RenderTarget as WebGPURenderTarget } from 'three/webgpu'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { RenderTexture } from '../../src/core/Portal/RenderTexture/RenderTexture'

// Select the same real target class each renderer-specific build exports.
const platform = vi.hoisted(() => ({ webgpu: false }))
vi.mock('#drei-platform', async () => {
  const { WebGLRenderTarget } = await import('three')
  const { RenderTarget } = await import('three/webgpu')
  return {
    RenderTarget: function (...args: ConstructorParameters<typeof RenderTarget>) {
      return platform.webgpu ? new RenderTarget(...args) : new WebGLRenderTarget(...args)
    },
  }
})

const SIZE = 16
// Use the same opt-in as the project's real GPU story checks. Default CI does not require a GPU adapter.
const nativeWebGPU = (import.meta as { env?: Record<string, string | undefined> }).env?.DREI_STRICT_GPU === '1'

describe.each(['WebGLRenderer', 'WebGPURenderer'] as const)('RenderTexture, %s', (rendererType) => {
  let canvas: HTMLCanvasElement
  let renderer: WebGLRenderer | WebGPURenderer
  let root: ReturnType<typeof createLegacyRoot>
  let state: RootState
  let texture: React.RefObject<Texture | null>
  let outer: RenderTarget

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
      // The WebGPU renderer API is exercised on its WebGL backend for portable CI.
      renderer = new WebGPURenderer({ canvas, forceWebGL: !nativeWebGPU })
      await renderer.init()
      if (nativeWebGPU) expect(renderer.backend.isWebGPUBackend).toBe(true)
      root = createWebGPURoot(canvas) as unknown as typeof root
      await root.configure({ ...config, renderer } as any)
      outer = new WebGPURenderTarget(SIZE, SIZE)
    }
    texture = React.createRef<Texture>()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    renderer?.setRenderTarget(null)
    root?.unmount()
    outer?.dispose()
    renderer?.dispose()
    canvas?.remove()
  })

  function Capture() {
    state = useThree()
    return null
  }

  function mount(color: string, frames = Infinity) {
    flushSync(() =>
      root.render(
        <>
          <Capture />
          <mesh>
            <planeGeometry />
            <meshBasicMaterial>
              <RenderTexture ref={texture} attach="map" width={SIZE} height={SIZE} samples={1} frames={frames}>
                <color attach="background" args={[color]} />
              </RenderTexture>
            </meshBasicMaterial>
          </mesh>
        </>
      )
    )
  }

  function target() {
    return (texture.current as Texture & { renderTarget: RenderTarget }).renderTarget
  }

  async function centerPixel() {
    if (renderer instanceof WebGLRenderer) {
      const pixel = new Uint16Array(4)
      renderer.readRenderTargetPixels(target() as WebGLRenderTarget, SIZE / 2, SIZE / 2, 1, 1, pixel)
      return Array.from(pixel, DataUtils.fromHalfFloat)
    }
    const pixel = await renderer.readRenderTargetPixelsAsync(target(), SIZE / 2, SIZE / 2, 1, 1)
    return Array.from(pixel as Uint16Array, DataUtils.fromHalfFloat)
  }

  test.each([false, true])('renders portal pixels and preserves caller target (offscreen=%s)', async (offscreen) => {
    mount('red')
    expect(texture.current).not.toBeNull()
    renderer.setRenderTarget(offscreen ? (outer as WebGLRenderTarget) : null)
    renderer.autoClear = false
    const mainPassTargets: unknown[] = []
    const originalRender = renderer.render.bind(renderer)
    vi.spyOn(renderer, 'render').mockImplementation(((scene: unknown, camera: unknown) => {
      if (scene === state.scene) mainPassTargets.push(renderer.getRenderTarget())
      return (originalRender as (scene: unknown, camera: unknown) => void)(scene, camera)
    }) as typeof renderer.render)
    state.advance(performance.now())
    expect(mainPassTargets).toHaveLength(1)
    expect(mainPassTargets[0]).toBe(offscreen ? outer : null)
    expect(renderer.getRenderTarget()).toBe(offscreen ? outer : null)
    expect(renderer.autoClear).toBe(false)
    const pixel = await centerPixel()
    expect(pixel[0]).toBeGreaterThan(0.9)
    expect(pixel[1]).toBeLessThan(0.01)
    expect(pixel[2]).toBeLessThan(0.01)
  })

  test('a finite frame count survives re-rendering', async () => {
    mount('red', 1)
    state.advance(performance.now())
    let pixel = await centerPixel()
    expect(pixel[0]).toBeGreaterThan(0.9)
    mount('blue', 1)
    state.advance(performance.now())
    pixel = await centerPixel()
    expect(pixel[0]).toBeGreaterThan(0.9)
    expect(pixel[2]).toBeLessThan(0.01)
  })
})
