import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { Clone, type CloneProps } from './Clone'

function fixture(multiple: boolean = true) {
  const geometry = new BoxGeometry()
  const red = new MeshBasicMaterial({ color: 'red' })
  const blue = new MeshBasicMaterial({ color: 'blue' })
  const mesh = new Mesh(geometry, multiple ? [red, blue] : red)
  const cloneGeometry = vi.spyOn(geometry, 'clone')
  const cloneRed = vi.spyOn(red, 'clone')
  const cloneBlue = vi.spyOn(blue, 'clone')
  return { mesh, red, blue, cloneGeometry, cloneRed, cloneBlue }
}

function renderClone(mesh: Mesh, deep?: CloneProps['deep']) {
  return renderToStaticMarkup(createElement(Clone, { object: mesh, deep, keys: ['geometry', 'material'] }))
}

describe('Clone', () => {
  it('does not clone geometry or materials by default', () => {
    const { mesh, cloneGeometry, cloneRed, cloneBlue } = fixture()
    renderClone(mesh)
    expect(cloneGeometry).not.toHaveBeenCalled()
    expect(cloneRed).not.toHaveBeenCalled()
    expect(cloneBlue).not.toHaveBeenCalled()
  })

  it.each([true, 'materialsOnly'] as const)('deep=%s clones every material in a material array', (deep) => {
    const { mesh, red, blue, cloneGeometry, cloneRed, cloneBlue } = fixture()
    const sourceMaterials = mesh.material
    renderClone(mesh, deep)
    expect(cloneRed).toHaveBeenCalledOnce()
    expect(cloneBlue).toHaveBeenCalledOnce()
    const redClone = cloneRed.mock.results[0].value
    const blueClone = cloneBlue.mock.results[0].value
    expect(redClone).not.toBe(red)
    expect(blueClone).not.toBe(blue)
    expect(redClone.color.equals(red.color)).toBe(true)
    expect(blueClone.color.equals(blue.color)).toBe(true)
    redClone.color.set('green')
    expect(red.color.getHexString()).toBe('ff0000')
    expect(mesh.material).toBe(sourceMaterials)
    expect(mesh.material).toEqual([red, blue])
    expect(cloneGeometry).toHaveBeenCalledTimes(deep === true ? 1 : 0)
  })

  it('geometriesOnly leaves a material array untouched', () => {
    const { mesh, cloneGeometry, cloneRed, cloneBlue } = fixture()
    renderClone(mesh, 'geometriesOnly')
    expect(cloneGeometry).toHaveBeenCalledOnce()
    expect(cloneRed).not.toHaveBeenCalled()
    expect(cloneBlue).not.toHaveBeenCalled()
  })

  it('still clones a single material with materialsOnly', () => {
    const { mesh, cloneGeometry, cloneRed, cloneBlue } = fixture(false)
    renderClone(mesh, 'materialsOnly')
    expect(cloneGeometry).not.toHaveBeenCalled()
    expect(cloneRed).toHaveBeenCalledOnce()
    expect(cloneBlue).not.toHaveBeenCalled()
  })
})
