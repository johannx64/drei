import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Color } from 'three'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { Line as LegacyLine } from './Line'
import { Line as WebGPULine } from '../../../webgpu/Geometry/Line/Line'

vi.mock('@react-three/fiber/legacy', () => ({
  useThree: (select: any) => select({ size: { width: 100, height: 100 } }),
}))
vi.mock('@react-three/fiber', () => ({ useThree: (select: any) => select({ size: { width: 100, height: 100 } }) }))

afterEach(() => vi.restoreAllMocks())

const points: [number, number, number][] = [
  [0, 0, 0],
  [1, 0, 0],
  [2, 0, 0],
  [3, 0, 0],
]
const colors: [number, number, number, number][] = [
  [1, 0, 0, 0],
  [0, 1, 0, 0.25],
  [0, 0, 1, 0.5],
  [1, 1, 1, 1],
]

describe.each([
  ['WebGL', LegacyLine],
  ['WebGPU', WebGPULine],
] as const)('%s Line geometry vertex colors', (_renderer, Line) => {
  function capture(
    vertexColors: typeof colors | readonly (Color | [number, number, number] | [number, number, number, number])[],
    segments = false
  ) {
    const positions = vi.spyOn(LineSegmentsGeometry.prototype, 'setPositions')
    renderToStaticMarkup(createElement(Line as typeof LegacyLine, { points, vertexColors, segments }))
    const geometry = positions.mock.contexts[0] as LineSegmentsGeometry
    const start = geometry.getAttribute('instanceColorStart')
    const end = geometry.getAttribute('instanceColorEnd')
    return { geometry, start, end }
  }

  it('pairs adjacent RGBA colors for every continuous segment', () => {
    const { geometry, start, end } = capture(colors)
    expect(geometry.instanceCount).toBe(3)
    expect(start.count).toBe(3)
    expect(end.count).toBe(3)
    expect([...Array(start.count)].map((_, i) => [start.getX(i), start.getY(i), start.getZ(i), start.getW(i)])).toEqual(
      colors.slice(0, -1)
    )
    expect([...Array(end.count)].map((_, i) => [end.getX(i), end.getY(i), end.getZ(i), end.getW(i)])).toEqual(
      colors.slice(1)
    )
  })

  it('preserves independent RGBA segment pairs', () => {
    const { geometry, start, end } = capture(colors, true)
    expect(geometry.instanceCount).toBe(2)
    expect(start.count).toBe(2)
    expect(end.count).toBe(2)
    expect([start.getW(0), end.getW(0), start.getW(1), end.getW(1)]).toEqual([0, 0.25, 0.5, 1])
  })

  it('defaults RGB opacity to one in a mixed-color continuous line', () => {
    const { start, end } = capture([new Color(1, 0, 0), [0, 1, 0], colors[2], colors[3]])
    expect(start.itemSize).toBe(4)
    expect(start.count).toBe(3)
    expect([start.getW(0), end.getW(0), start.getW(1), end.getW(1), start.getW(2), end.getW(2)]).toEqual([
      1, 1, 1, 0.5, 0.5, 1,
    ])
  })

  it('preserves existing continuous RGB geometry', () => {
    const { start, end } = capture(colors.map((c) => c.slice(0, 3) as [number, number, number]))
    expect(start.itemSize).toBe(3)
    expect(start.count).toBe(3)
    expect(end.count).toBe(3)
    expect([start.getX(1), start.getY(1), start.getZ(1)]).toEqual([0, 1, 0])
    expect([end.getX(1), end.getY(1), end.getZ(1)]).toEqual([0, 0, 1])
  })
})
