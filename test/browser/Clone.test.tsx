import * as React from 'react'
import { createRoot, flushSync } from '@react-three/fiber/legacy'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { Clone } from '../../src/core/Helpers/Clone/Clone'

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.appendChild(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({
    gl: renderer,
    frameloop: 'never',
    size: { width: 100, height: 100, top: 0, left: 0 },
  })
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test.each([true, 'materialsOnly'] as const)(
  'Clone deep=%s preserves and independently copies material slots',
  async (deep) => {
    const geometry = new BoxGeometry()
    geometry.clearGroups()
    geometry.addGroup(0, 18, 0)
    geometry.addGroup(18, 18, 1)
    const materials = [new MeshBasicMaterial({ color: 'red' }), new MeshBasicMaterial({ color: 'blue' })]
    const source = new Group()
    source.add(new Mesh(geometry, materials))
    const ref = React.createRef<Group>()
    flushSync(() => root.render(<Clone object={source} deep={deep} ref={ref} />))
    await expect.poll(() => ref.current?.children.length).toBe(1)
    const mesh = ref.current!.children[0] as Mesh<BoxGeometry, MeshBasicMaterial[]>
    expect(mesh.material).not.toBe(materials)
    expect(mesh.material).toHaveLength(2)
    expect(mesh.material[0]).not.toBe(materials[0])
    expect(mesh.material[1]).not.toBe(materials[1])
    expect(mesh.material.map((material) => material.color.getHexString())).toEqual(['ff0000', '0000ff'])
    mesh.material[0].color.set('green')
    expect(materials[0].color.getHexString()).toBe('ff0000')
    if (deep === true) expect(mesh.geometry).not.toBe(geometry)
    else expect(mesh.geometry).toBe(geometry)
  }
)
