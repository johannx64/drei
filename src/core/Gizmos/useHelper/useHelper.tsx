import * as React from 'react'
import { Object3D } from '#three'
import { useThree, useFrame } from '@react-three/fiber/extension'
import { Falsey } from 'utility-types'

type HelperType = Object3D & { update: () => void; dispose: () => void }
type HelperConstructor = new (...args: any[]) => any
// Helpers whose constructor takes no arguments (three-mesh-bvh's BVHHelper
// extends Group) yield an empty tuple; that must map to [], not never, or no
// argument list is assignable at all.
type HelperArgs<T> = T extends [infer _, ...infer R] ? R : []
// What the helper is built on: its constructor's first parameter (an Object3D for
// three's helpers, a Raycaster for RaycasterHelper).
type HelperTarget<T> = T extends [infer F, ...any[]] ? F : Object3D

/**
 * Adds a helper visualization to an existing object. Auto-updates and removes on unmount.
 *
 * @param object3D - Ref to the object (pass falsey to hide)
 * @param helperConstructor - THREE helper class (BoxHelper, etc.)
 * @param args - Additional args for the helper constructor
 *
 * @example
 * ```jsx
 * const mesh = useRef()
 * useHelper(mesh, BoxHelper, 'cyan')
 * <mesh ref={mesh} />
 * ```
 */
export function useHelper<T extends HelperConstructor>(
  object3D: React.RefObject<HelperTarget<ConstructorParameters<T>> | null> | Falsey,
  helperConstructor: T,
  ...args: HelperArgs<ConstructorParameters<T>>
) {
  const helper = React.useRef<HelperType>(null)
  const scene = useThree((state) => state.scene)
  const registration = React.useRef<{
    target: unknown
    constructor: T
    args: unknown[]
    scene: typeof scene
    dispose: () => void
  } | null>(null)
  React.useLayoutEffect(() => {
    const target = object3D && object3D.current
    const previous = registration.current
    if (
      previous &&
      previous.target === target &&
      previous.constructor === helperConstructor &&
      previous.scene === scene &&
      previous.args.length === args.length &&
      args.every((arg, i) => Object.is(arg, previous.args[i]))
    )
      return

    previous?.dispose()
    registration.current = null
    helper.current = null
    if (target && helperConstructor) {
      const currentHelper: HelperType = new (helperConstructor as any)(target, ...args)
      helper.current = currentHelper
      // Prevent the helpers from blocking rays
      currentHelper.traverse((child) => (child.raycast = () => null))
      scene.add(currentHelper)
      registration.current = {
        target,
        constructor: helperConstructor,
        args: [...args],
        scene,
        dispose: () => {
          scene.remove(currentHelper)
          currentHelper.dispose?.()
        },
      }
    }
  })
  React.useLayoutEffect(
    () => () => {
      registration.current?.dispose()
      registration.current = null
      helper.current = null
    },
    []
  )

  useFrame(() => void helper.current?.update?.())
  return helper
}

//

export type HelperProps<T extends HelperConstructor> = {
  type: T
  args?: HelperArgs<ConstructorParameters<T>>
}

/**
 * Declarative component for adding helpers to parent mesh.
 *
 * @example
 * ```jsx
 * <mesh>
 *   <boxGeometry />
 *   <Helper type={BoxHelper} args={['cyan']} />
 * </mesh>
 * ```
 */
export const Helper = <T extends HelperConstructor>({
  type: helperConstructor,
  args = [] as never,
}: HelperProps<T>) => {
  const thisRef = React.useRef<Object3D>(null!)
  // <Helper> always builds on its parent, an Object3D
  const parentRef = React.useRef<HelperTarget<ConstructorParameters<T>>>(null!)

  React.useLayoutEffect(() => {
    parentRef.current = thisRef.current.parent as HelperTarget<ConstructorParameters<T>>
  })

  useHelper(parentRef, helperConstructor, ...args)

  return <object3D ref={thisRef} />
}
