import * as React from 'react'
import { CatmullRomCurve3, Color, Vector3 } from '#three'
import type { Line2 } from '#three-addons'
import { Line, LineProps } from '#drei-platform'
import { ForwardRefComponent } from '../../../utils/ts-utils'

export type CatmullRomLineProps = Omit<LineProps, 'ref' | 'segments'> & {
  closed?: boolean
  curveType?: 'centripetal' | 'chordal' | 'catmullrom'
  tension?: number
  segments?: number
  /** Optional Line component override (for storybook platform switching) */
  LineComponent?: React.ComponentType<LineProps>
}

/**
 * Renders a THREE.Line2 using THREE.CatmullRomCurve3 for interpolation.
 *
 * @example Basic usage
 * ```jsx
 * <CatmullRomLine
 *   points={[[0, 0, 0], [1, 1, 0], [2, 0, 0]]}
 *   closed={false}
 *   curveType="centripetal"
 *   tension={0.5}
 *   color="black"
 *   lineWidth={1}
 * />
 * ```
 */
export const CatmullRomLine: ForwardRefComponent<CatmullRomLineProps, Line2> = /* @__PURE__ */ React.forwardRef<
  Line2,
  CatmullRomLineProps
>(function CatmullRomLine(
  {
    points,
    closed = false,
    curveType = 'centripetal',
    tension = 0.5,
    segments = 20,
    vertexColors,
    LineComponent,
    ...rest
  },
  ref
) {
  const LineComp = LineComponent ?? Line
  const curve = React.useMemo(() => {
    const mappedPoints = points.map((pt) =>
      pt instanceof Vector3 ? pt : new Vector3(...(pt as [number, number, number]))
    )

    return new CatmullRomCurve3(mappedPoints, closed, curveType, tension)
  }, [points, closed, curveType, tension])

  const segmentedPoints = React.useMemo(() => curve.getPoints(segments), [curve, segments])

  const interpolatedVertexColors = React.useMemo(() => {
    if (!vertexColors || vertexColors.length < 2) return undefined

    if (vertexColors.length === segments + 1) return vertexColors

    const mappedColors = vertexColors.map((color) =>
      color instanceof Color ? color : new Color(...(color as [number, number, number]))
    )
    const opacities = vertexColors.some((color) => Array.isArray(color) && color.length === 4)
      ? vertexColors.map((color) => (Array.isArray(color) ? (color[3] ?? 1) : 1))
      : undefined
    if (closed) {
      mappedColors.push(mappedColors[0].clone())
      opacities?.push(opacities[0])
    }

    const toVertexColor = (color: Color, opacity?: number): Color | [number, number, number, number] =>
      opacity === undefined ? color : [color.r, color.g, color.b, opacity]
    const iColors = [toVertexColor(mappedColors[0], opacities?.[0])]
    const divisions = segments / (mappedColors.length - 1)
    for (let i = 1; i < segments; i++) {
      const alpha = (i % divisions) / divisions
      const colorIndex = Math.floor(i / divisions)
      const color = mappedColors[colorIndex].clone().lerp(mappedColors[colorIndex + 1], alpha)
      const opacity = opacities
        ? opacities[colorIndex] + (opacities[colorIndex + 1] - opacities[colorIndex]) * alpha
        : undefined
      iColors.push(toVertexColor(color, opacity))
    }
    iColors.push(toVertexColor(mappedColors[mappedColors.length - 1], opacities?.[mappedColors.length - 1]))

    return iColors
  }, [vertexColors, segments, closed])

  return <LineComp ref={ref} points={segmentedPoints} vertexColors={interpolatedVertexColors} {...rest} />
})
