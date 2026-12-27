import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { BoxGeometry, Mesh, MeshBasicMaterial, Scene } from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { expect, test, vi } from 'vitest'
import { useVariants } from '../../src/core/Loaders/useVariants/useVariants'

test('a delayed material from an older variant does not overwrite a newer selection', async () => {
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  const geometry = new BoxGeometry()
  const original = new MeshBasicMaterial({ color: 'white' })
  const red = new MeshBasicMaterial({ color: 'red' })
  const blue = new MeshBasicMaterial({ color: 'blue' })
  const mesh = new Mesh(geometry, original)
  mesh.userData.gltfExtensions = {
    KHR_materials_variants: {
      mappings: [
        { material: 0, variants: [0] },
        { material: 1, variants: [1] },
      ],
    },
  }
  const scene = new Scene()
  scene.add(mesh)
  let resolveRed: (material: MeshBasicMaterial) => void
  const redPromise = new Promise<MeshBasicMaterial>((resolve) => {
    resolveRed = resolve
  })
  const model = {
    scene,
    userData: { gltfExtensions: { KHR_materials_variants: { variants: [{ name: 'red' }, { name: 'blue' }] } } },
    parser: {
      getDependencies: async () => [red, blue],
      getDependency: vi.fn((_type: string, index: number) => (index === 0 ? redPromise : Promise.resolve(blue))),
      assignFinalMaterial: vi.fn(),
    },
  } as unknown as GLTF
  let select: ReturnType<typeof useVariants>['setVariant']
  function Example() {
    select = useVariants(model).setVariant
    return null
  }
  try {
    flushSync(() => root.render(<Example />))
    await expect.poll(() => model.parser.getDependency).toHaveBeenCalledWith('material', 0)
    flushSync(() => select!('blue'))
    await expect.poll(() => mesh.material).toBe(blue)
    resolveRed!(red)
    await redPromise
    await Promise.resolve()
    expect(mesh.material).toBe(blue)
  } finally {
    root.unmount()
    host.remove()
    geometry.dispose()
    original.dispose()
    red.dispose()
    blue.dispose()
  }
})
