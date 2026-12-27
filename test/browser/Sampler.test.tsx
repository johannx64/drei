import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { BoxGeometry, InstancedBufferAttribute, Mesh, MeshBasicMaterial } from 'three'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { useSurfaceSampler, type TransformFn } from '../../src/core/Helpers/Sampler/Sampler'

let host: HTMLDivElement
let root: ReturnType<typeof createRoot>
let mesh: Mesh
let buffer: InstancedBufferAttribute | undefined
const transform: TransformFn = ({ dummy }, i) => dummy.position.set(i + 1, 2, 3)

function Example({ count }: { count: number }) {
  const meshRef = React.useRef(mesh)
  buffer = useSurfaceSampler(meshRef, count, transform)
  return null
}

function render(count: number) {
  flushSync(() => root.render(<Example count={count} />))
}

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial())
  buffer = undefined
})

afterEach(() => {
  root.unmount()
  host.remove()
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('the returned matrix attribute grows and shrinks when count changes', () => {
  render(2)
  expect(buffer?.count).toBe(2)
  render(5)
  expect(buffer?.count).toBe(5)
  expect(Array.from(buffer!.array.slice(4 * 16 + 12, 4 * 16 + 15))).toEqual([5, 2, 3])
  render(1)
  expect(buffer?.count).toBe(1)
  expect(Array.from(buffer!.array.slice(12, 15))).toEqual([1, 2, 3])
})
