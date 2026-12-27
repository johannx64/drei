import { describe, expect, it, vi } from 'vitest'
import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Vector3 } from 'three'
import { CubicBezierLine } from './CubicBezierLine'
import type { LineProps } from '#drei-platform'

// Exercise the renderer-independent curve calculation with real React and Three.
// The platform Line itself needs a renderer, so capture its public props instead.
vi.mock('#drei-platform', () => ({ Line: () => null }))

const controlPoints = {
  start: [0, 0, 0] as [number, number, number],
  midA: [0, 4, 0] as [number, number, number],
  midB: [4, 4, 2] as [number, number, number],
  end: [4, 0, 2] as [number, number, number],
}

function renderLine(props: Partial<ComponentProps<typeof CubicBezierLine>> = {}) {
  const LineComponent = vi.fn((_props: LineProps) => null)
  renderToStaticMarkup(createElement(CubicBezierLine, { ...controlPoints, ...props, LineComponent }))
  expect(LineComponent).toHaveBeenCalledTimes(1)
  return LineComponent.mock.calls[0][0]
}

describe('CubicBezierLine', () => {
  it('samples a cubic curve at both endpoints and three interior parameters', () => {
    const { points } = renderLine({ segments: 4 })
    expect(points).toEqual([
      new Vector3(0, 0, 0),
      new Vector3(0.625, 2.25, 0.3125),
      new Vector3(2, 3, 1),
      new Vector3(3.375, 2.25, 1.6875),
      new Vector3(4, 0, 2),
    ])
  })

  it('uses 20 segments by default', () => {
    const { points } = renderLine()
    expect(points).toHaveLength(21)
    expect(points[0]).toEqual(new Vector3(0, 0, 0))
    expect(points[20]).toEqual(new Vector3(4, 0, 2))
  })

  it('accepts Vector3 controls without mutating them', () => {
    const start = new Vector3(...controlPoints.start)
    const midA = new Vector3(...controlPoints.midA)
    const midB = new Vector3(...controlPoints.midB)
    const end = new Vector3(...controlPoints.end)
    const { points } = renderLine({ start, midA, midB, end, segments: 2 })
    expect(points).toEqual([start, new Vector3(2, 3, 1), end])
    expect([start, midA, midB, end].map((point) => point.toArray())).toEqual([
      controlPoints.start,
      controlPoints.midA,
      controlPoints.midB,
      controlPoints.end,
    ])
  })

  it('forwards line styling without forwarding curve controls', () => {
    const line = renderLine({ color: 'hotpink', lineWidth: 3, dashed: true, segments: 2 })
    expect(line).toMatchObject({ color: 'hotpink', lineWidth: 3, dashed: true })
    expect(line).not.toHaveProperty('segments')
    expect(line).not.toHaveProperty('start')
    expect(line).not.toHaveProperty('midA')
    expect(line).not.toHaveProperty('midB')
    expect(line).not.toHaveProperty('end')
  })
})
