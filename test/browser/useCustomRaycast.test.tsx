import * as React from 'react'
import { createRoot, flushSync } from '@react-three/fiber/legacy'
import { type Camera, type Intersection, Mesh, OrthographicCamera, Raycaster, Scene, WebGLRenderer } from 'three'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { useCustomRaycast } from '../../src/core/Portal/useCustomRaycast/useCustomRaycast'

let canvas: HTMLCanvasElement
let root: ReturnType<typeof createRoot>
let renderer: WebGLRenderer
let scene: Scene

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.appendChild(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  scene = new Scene()
  await root.configure({
    gl: renderer,
    scene,
    frameloop: 'never',
    dpr: 1,
    size: { width: 200, height: 200, top: 0, left: 0 },
  })
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

function camera(x = 0) {
  const result = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  result.position.set(x, 0, 5)
  result.updateMatrixWorld(true)
  return result
}

function Box({ camera, options }: { camera: Camera; options?: Partial<Raycaster> }) {
  const raycast = useCustomRaycast(camera, options)
  return (
    <mesh name="target" raycast={raycast}>
      <boxGeometry />
      <meshBasicMaterial />
    </mesh>
  )
}

function render(camera: Camera, options?: Partial<Raycaster>) {
  flushSync(() => root.render(<Box camera={camera} options={options} />))
  scene.updateMatrixWorld(true)
}

function hits() {
  const mesh = scene.getObjectByName('target') as Mesh
  const intersects: Intersection[] = []
  mesh.raycast(new Raycaster(), intersects)
  return intersects
}

describe('useCustomRaycast', () => {
  test('raycasts from the custom camera and follows a replacement camera', () => {
    const centered = camera()
    const offset = camera(4)
    render(centered)
    expect(hits().length).toBeGreaterThan(0)
    expect(hits()[0].point.z).toBeCloseTo(0.5)

    render(offset)
    expect(hits()).toHaveLength(0)

    render(centered)
    expect(hits().length).toBeGreaterThan(0)
  })

  test('applies updated raycaster bounds and resets removed options', () => {
    const centered = camera()
    render(centered, { far: 10 })
    expect(hits().length).toBeGreaterThan(0)
    render(centered, { far: 2 })
    expect(hits()).toHaveLength(0)
    render(centered)
    expect(hits().length).toBeGreaterThan(0)
  })
})
