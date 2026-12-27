import * as React from 'react'
import { createRoot, flushSync, useThree, type RootState } from '@react-three/fiber/legacy'
import { Object3D, Vector3, WebGLRenderer, type Intersection } from 'three'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { CycleRaycast, type CycleRaycastProps } from '../../src/core/UI/CycleRaycast/CycleRaycast'

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>
let getState: RootState['get']
let version: number
let committed: number

function Capture({ revision }: { revision: number }) {
  const get = useThree((state) => state.get)
  React.useEffect(() => {
    getState = get
    committed = revision
  }, [get, revision])
  return null
}

const callback = () => vi.fn((_hits: Intersection[], _cycle: number) => null)
const hit = (distance: number): Intersection => ({ distance, object: new Object3D(), point: new Vector3() })

async function render(onChanged?: CycleRaycastProps['onChanged']) {
  const revision = ++version
  flushSync(() =>
    root.render(
      <>
        <CycleRaycast onChanged={onChanged} />
        <Capture revision={revision} />
      </>
    )
  )
  await expect.poll(() => committed).toBe(revision)
}

function filter(hits: Intersection[]) {
  const state = getState()
  return state.events.filter!(hits, state)
}

function tab() {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', keyCode: 9, bubbles: true }))
}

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
  committed = version = 0
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('uses the latest onChanged callback without losing the current raycast cycle', async () => {
  const hits = [hit(1), hit(2), hit(3)]
  const first = callback()
  const replacement = callback()
  await render(first)
  const installed = getState().events.filter
  expect(filter(hits)).toEqual(hits)
  expect(first).toHaveBeenLastCalledWith(hits, 0)
  tab()
  expect(first).toHaveBeenLastCalledWith(hits, 1)

  await render(replacement)
  expect(getState().events.filter).toBe(installed)
  expect(filter(hits)).toEqual([hits[1], hits[2], hits[0]])
  tab()
  expect(replacement).toHaveBeenLastCalledWith(hits, 2)
  expect(first).toHaveBeenCalledTimes(2)
  expect(filter(hits)).toEqual([hits[2], hits[0], hits[1]])
})

test('supports adding and removing the optional onChanged callback', async () => {
  const hits = [hit(1), hit(2)]
  const onChanged = callback()
  await render()
  filter(hits)
  await render(onChanged)
  tab()
  expect(onChanged).toHaveBeenLastCalledWith(hits, 1)
  await render()
  tab()
  expect(onChanged).toHaveBeenCalledTimes(1)
})
