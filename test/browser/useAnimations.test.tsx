import * as React from 'react'
import { createRoot, flushSync } from '@react-three/fiber/legacy'
import { AnimationClip, NumberKeyframeTrack, Object3D, WebGLRenderer } from 'three'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { useAnimations } from '../../src/core/Helpers/useAnimations/useAnimations'

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>
let object: Object3D
let api: ReturnType<typeof useAnimations>
let revision: number
let committed: number

const clip = (name: string) => new AnimationClip(name, 1, [new NumberKeyframeTrack('.position[x]', [0, 1], [0, 1])])

function Probe({ clips, version }: { clips: AnimationClip[]; version: number }) {
  const value = useAnimations(clips, object)
  React.useEffect(() => {
    api = value
    committed = version
  }, [value, version])
  return null
}

async function render(clips: AnimationClip[]) {
  const version = ++revision
  flushSync(() => root.render(<Probe clips={clips} version={version} />))
  await expect.poll(() => committed).toBe(version)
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
  object = new Object3D()
  revision = committed = 0
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

describe('useAnimations cleanup', () => {
  test('uncaches the previous clip when the clip array changes', async () => {
    const previous = clip('walk')
    const next = clip('walk')
    await render([previous])
    const mixer = api.mixer
    const action = api.actions.walk!.play()
    mixer.update(0.5)
    expect(object.position.x).toBeCloseTo(0.5)
    expect(mixer.existingAction(previous, object)).toBe(action)

    await render([next])
    expect(mixer.existingAction(previous, object) === null).toBe(true)
    const replacement = api.actions.walk!.play()
    expect(replacement.getClip()).toBe(next)
    expect(replacement).not.toBe(action)
    mixer.update(0.25)
    expect(object.position.x).toBeCloseTo(0.25)
  })

  test('does not instantiate unused actions during cleanup', async () => {
    const used = clip('used')
    const unused = clip('unused')
    await render([used, unused])
    api.actions.used!.play()
    const mixer = api.mixer
    const makeAction = vi.spyOn(mixer, 'clipAction')
    expect(mixer.existingAction(unused, object)).toBeNull()

    await render([])
    expect(makeAction).not.toHaveBeenCalled()
    expect(mixer.existingAction(used, object) === null).toBe(true)
    expect(mixer.existingAction(unused, object)).toBeNull()
  })

  test('keeps the playing action when the clip array is unchanged', async () => {
    const clips = [clip('walk')]
    await render(clips)
    const action = api.actions.walk!.play()
    await render(clips)
    expect(api.actions.walk).toBe(action)
    expect(action.isRunning()).toBe(true)
  })

  test('uncaches the action when the hook unmounts', async () => {
    const walk = clip('walk')
    await render([walk])
    api.actions.walk!.play()
    const mixer = api.mixer
    flushSync(() => root.render(<></>))
    await expect.poll(() => mixer.existingAction(walk, object) === null).toBe(true)
  })
})
