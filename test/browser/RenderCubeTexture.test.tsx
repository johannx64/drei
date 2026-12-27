import * as React from 'react'
import { createRoot as createLegacyRoot, flushSync } from '@react-three/fiber/legacy'
import { createRoot as createWebGPURoot, useThree, type RootState } from '@react-three/fiber'
import { WebGLRenderer, DataUtils, type WebGLCubeRenderTarget, type Mesh, type MeshBasicMaterial } from 'three'
import { WebGPURenderer } from 'three/webgpu'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { RenderCubeTexture, type RenderCubeTextureApi } from '../../src/core/Portal/RenderCubeTexture/RenderCubeTexture'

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

const nativeWebGPU = (import.meta as { env?: Record<string, string | undefined> }).env?.DREI_STRICT_GPU === '1'

describe.each(['WebGLRenderer', 'WebGPURenderer'] as const)('RenderCubeTexture, %s', (rendererType) => {
  let canvas: HTMLCanvasElement
  let renderer: WebGLRenderer | WebGPURenderer
  let root: ReturnType<typeof createLegacyRoot>
  let state: RootState
  let cube: React.RefObject<RenderCubeTextureApi | null>
  let mesh: React.RefObject<Mesh | null>

  beforeEach(async () => {
    canvas = document.createElement('canvas')
    document.body.appendChild(canvas)
    const config = { dpr: 1, frameloop: 'never' as const, size: { width: 64, height: 64, top: 0, left: 0 } }
    platform.webgpu = rendererType === 'WebGPURenderer'
    if (rendererType === 'WebGLRenderer') {
      renderer = new WebGLRenderer({ canvas })
      root = createLegacyRoot(canvas)
      await root.configure({ ...config, gl: renderer })
    } else {
      renderer = new WebGPURenderer({ canvas, forceWebGL: !nativeWebGPU })
      await renderer.init()
      if (nativeWebGPU) expect(renderer.backend.isWebGPUBackend).toBe(true)
      root = createWebGPURoot(canvas) as unknown as typeof root
      await root.configure({ ...config, renderer } as any)
    }
    cube = React.createRef<RenderCubeTextureApi>()
    mesh = React.createRef<Mesh>()
  })

  afterEach(() => {
    root?.unmount()
    renderer?.dispose()
    canvas?.remove()
  })

  function Capture() {
    state = useThree()
    return null
  }

  function mount(resolution: number, color: string, frames = Infinity) {
    flushSync(() =>
      root.render(
        <>
          <Capture />
          <mesh ref={mesh}>
            <sphereGeometry />
            <meshBasicMaterial>
              <RenderCubeTexture ref={cube} attach="envMap" resolution={resolution} frames={frames}>
                <color attach="background" args={[color]} />
              </RenderCubeTexture>
            </meshBasicMaterial>
          </mesh>
        </>
      )
    )
  }

  async function capture(resolution: number, channel: number) {
    state.advance(performance.now())
    const fbo = cube.current!.fbo
    expect(fbo.width).toBe(resolution)
    expect(fbo.height).toBe(resolution)
    expect(fbo.texture.images.map((face) => [face.width, face.height])).toEqual(
      Array.from({ length: 6 }, () => [resolution, resolution])
    )
    expect((mesh.current!.material as MeshBasicMaterial).envMap).toBe(fbo.texture)
    let pixel: Uint16Array
    if (renderer instanceof WebGLRenderer) {
      pixel = new Uint16Array(4)
      renderer.readRenderTargetPixels(fbo as WebGLCubeRenderTarget, resolution / 2, resolution / 2, 1, 1, pixel, 0)
    } else {
      pixel = (await renderer.readRenderTargetPixelsAsync(fbo, resolution / 2, resolution / 2, 1, 1, 0)) as Uint16Array
    }
    expect(DataUtils.fromHalfFloat(pixel[channel])).toBeGreaterThan(0.9)
    return fbo
  }

  test('resizing updates both ping-pong buffers without remounting', async () => {
    mount(8, 'red')
    const first = await capture(8, 0)
    const second = await capture(8, 0)
    expect(first).not.toBe(second)
    const camera = cube.current!.camera
    mount(16, 'blue')
    expect(cube.current!.camera).toBe(camera)
    expect(await capture(16, 2)).toBe(first)
    expect(await capture(16, 2)).toBe(second)
  })

  test('a new resolution recaptures a finite texture without resetting on ordinary rerenders', async () => {
    mount(8, 'red', 1)
    await capture(8, 0)
    mount(8, 'blue', 1)
    await capture(8, 0)
    mount(16, 'blue', 1)
    await capture(16, 2)
    mount(16, 'red', 1)
    await capture(16, 2)
  })
})
