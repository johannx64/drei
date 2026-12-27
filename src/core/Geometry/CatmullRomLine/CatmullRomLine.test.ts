import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { Color } from '#three'
import { CatmullRomLine, type CatmullRomLineProps } from './CatmullRomLine'

vi.mock('#drei-platform', () => ({ Line: () => null }))

type VertexColors = NonNullable<CatmullRomLineProps['vertexColors']>

function captureColors(vertexColors: VertexColors, segments: number, closed = false) {
  let captured: CatmullRomLineProps['vertexColors']
  const Capture: NonNullable<CatmullRomLineProps['LineComponent']> = (props) => {
    captured = props.vertexColors
    return null
  }
  renderToStaticMarkup(
    createElement(CatmullRomLine, {
      points: [
        [0, 0, 0],
        [1, 1, 0],
        [2, 0, 0],
      ],
      vertexColors,
      segments,
      closed,
      LineComponent: Capture,
    })
  )
  return captured!
}

describe('CatmullRomLine vertex colors', () => {
  it('preserves alpha when resampling RGBA stops', () => {
    const colors = captureColors(
      [
        [1, 0, 0, 0],
        [0, 0, 1, 1],
      ],
      4
    )
    expect(colors).toEqual([
      [1, 0, 0, 0],
      [0.75, 0, 0.25, 0.25],
      [0.5, 0, 0.5, 0.5],
      [0.25, 0, 0.75, 0.75],
      [0, 0, 1, 1],
    ])
  })

  it('closes the RGBA gradient without altering the supplied stops', () => {
    const stops: VertexColors = [
      [1, 0, 0, 0],
      [0, 0, 1, 1],
    ]
    const colors = captureColors(stops, 4, true)
    expect(colors).toEqual([
      [1, 0, 0, 0],
      [0.5, 0, 0.5, 0.5],
      [0, 0, 1, 1],
      [0.5, 0, 0.5, 0.5],
      [1, 0, 0, 0],
    ])
    expect(stops).toEqual([
      [1, 0, 0, 0],
      [0, 0, 1, 1],
    ])
  })

  it('preserves existing RGB interpolation', () => {
    const colors = captureColors([new Color(1, 0, 0), [0, 0, 1]], 2)
    expect(colors.map((c) => (c instanceof Color ? c.toArray() : c))).toEqual([
      [1, 0, 0],
      [0.5, 0, 0.5],
      [0, 0, 1],
    ])
  })

  it('defaults RGB opacity to one when resampling mixed stops', () => {
    expect(captureColors([new Color(1, 0, 0), [0, 1, 0], [0, 0, 1, 0]], 4)).toEqual([
      [1, 0, 0, 1],
      [0.5, 0.5, 0, 1],
      [0, 1, 0, 1],
      [0, 0.5, 0.5, 0.5],
      [0, 0, 1, 0],
    ])
  })

  it('keeps already sampled RGBA stops unchanged', () => {
    const stops: VertexColors = [
      [1, 0, 0, 0],
      [0, 1, 0, 0.5],
      [0, 0, 1, 1],
    ]
    expect(captureColors(stops, 2)).toBe(stops)
  })
})
