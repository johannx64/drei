import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { BoxGeometry, BoxHelper, Mesh, MeshBasicMaterial, WebGLRenderer } from 'three'
import { useHelper } from '../../src/core/Gizmos/useHelper/useHelper'

extend({ Mesh, BoxGeometry, MeshBasicMaterial })

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', dpr: 1, size: { width: 100, height: 100, top: 0, left: 0 } })
})

afterEach(() => {
  vi.restoreAllMocks()
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('a stable ref with a replaced mesh updates and disposes its helper', () => {
  const ref = React.createRef<Mesh>()
  let helper: ReturnType<typeof useHelper<typeof BoxHelper>>
  function Capture({ id }: { id: string }) {
    helper = useHelper(ref, BoxHelper, 'cyan')
    return (
      <mesh key={id} ref={ref}>
        <boxGeometry />
        <meshBasicMaterial />
      </mesh>
    )
  }
  flushSync(() => root.render(<Capture id="first" />))
  const firstMesh = ref.current
  const original = helper!.current as BoxHelper
  expect(original.object).toBe(firstMesh)
  const disposed = vi.fn()
  original.geometry.addEventListener('dispose', disposed)
  flushSync(() => root.render(<Capture id="first" />))
  expect(helper!.current).toBe(original)
  flushSync(() => root.render(<Capture id="replacement" />))
  expect(ref.current).not.toBe(firstMesh)
  expect(helper!.current).not.toBe(original)
  expect((helper!.current as BoxHelper).object).toBe(ref.current)
  expect(disposed).toHaveBeenCalledTimes(1)
})
