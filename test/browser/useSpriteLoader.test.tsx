import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Texture, WebGLRenderer } from 'three'
import { useSpriteLoader } from '../../src/core/Loaders/useSpriteLoader/useSpriteLoader'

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

function sheet(color: string) {
  const image = document.createElement('canvas')
  image.width = 8
  image.height = 4
  const ctx = image.getContext('2d')!
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 8, 4)
  return image.toDataURL()
}

test('a changed image-only sprite URL loads the next real image', async () => {
  let result: ReturnType<typeof useSpriteLoader>['spriteObj']
  function Capture({ url }: { url: string }) {
    result = useSpriteLoader(url, null, null, 2).spriteObj
    return null
  }
  const red = sheet('red')
  const blue = sheet('blue')
  root.render(<Capture url={red} />)
  await expect.poll(() => result?.spriteTexture.image?.src).toBe(red)
  root.render(<Capture url={blue} />)
  await expect.poll(() => result?.spriteTexture.image?.src).toBe(blue)
})

test('onLoad is called with the loaded sheet, not the empty initial texture', async () => {
  const onLoad = vi.fn()
  const url = sheet('green')
  function Capture() {
    useSpriteLoader(url, null, null, 2, onLoad)
    return null
  }
  root.render(<Capture />)
  await expect.poll(() => onLoad.mock.calls.some(([texture]) => (texture as Texture).image?.src === url)).toBe(true)
  expect(onLoad).toHaveBeenCalledTimes(1)
  expect(onLoad.mock.calls[0][0].image.src).toBe(url)
})
