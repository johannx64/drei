import { BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { PositionMesh } from '../../src/core/Helpers/Instances/Instances'

test('raycasting excludes the first instance beyond the visible draw range', () => {
  const geometry = new BoxGeometry()
  const material = new MeshBasicMaterial()
  const mesh = new InstancedMesh(geometry, material, 2)
  const visible = new PositionMesh()
  const hidden = new PositionMesh()
  visible.instance.current = mesh
  hidden.instance.current = mesh
  visible.instanceKey.current = visible
  hidden.instanceKey.current = hidden
  mesh.userData.instances = [visible.instanceKey, hidden.instanceKey]
  mesh.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, 0))
  mesh.setMatrixAt(1, new Matrix4().makeTranslation(3, 0, 0))
  mesh.count = 1
  mesh.updateMatrixWorld(true)
  const rays = [
    new Raycaster(new Vector3(0, 0, 5), new Vector3(0, 0, -1)),
    new Raycaster(new Vector3(3, 0, 5), new Vector3(0, 0, -1)),
  ]
  try {
    expect(rays[0].intersectObject(visible, false).map((hit) => hit.instanceId)).toContain(0)
    expect(rays[1].intersectObject(hidden, false)).toHaveLength(0)
  } finally {
    mesh.dispose()
    geometry.dispose()
    material.dispose()
  }
})
