import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { outlineMaterial, toonMaterial } from './materials'
import type { Scatter } from './terrain'

const toonCache = new Map<string, THREE.ShaderMaterial>()
const lineCache = new Map<string, THREE.ShaderMaterial>()

function toon(color: string, tone?: number, glow?: boolean) {
  const key = `${color}|${tone}|${glow}`
  if (!toonCache.has(key)) toonCache.set(key, toonMaterial({ color, tone, glow }))
  return toonCache.get(key)!
}

function line(width: number, wind = 0) {
  const key = `${width}|${wind}`
  if (!lineCache.has(key)) lineCache.set(key, outlineMaterial(width, wind))
  return lineCache.get(key)!
}

/** Welded copy with averaged normals, so the ink line has no gaps at corners. */
export function hull(geo: THREE.BufferGeometry) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', geo.attributes.position.clone())
  if (geo.index) g.setIndex(geo.index.clone())
  const welded = mergeVertices(g, 1e-3)
  welded.computeVertexNormals()
  return welded
}

export interface ShapeProps {
  geo: THREE.BufferGeometry
  color: string
  tone?: number
  glow?: boolean
  ink?: number
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number | [number, number, number]
  children?: ReactNode
}

const hulls = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>()

/** One cel-shaded mesh with its ink outline. */
export function Shape({ geo, color, tone, glow, ink = 0.035, children, ...rest }: ShapeProps) {
  if (!hulls.has(geo)) hulls.set(geo, hull(geo))
  return (
    <group {...rest}>
      <mesh geometry={geo} material={toon(color, tone, glow)} />
      {ink > 0 && <mesh geometry={hulls.get(geo)} material={line(ink)} />}
      {children}
    </group>
  )
}

interface FieldProps {
  geo: THREE.BufferGeometry
  items: Scatter[]
  color: (item: Scatter) => string
  tone: number
  ink?: number
  wind?: number
  lift?: number
  squash?: number
}

const dummy = new THREE.Object3D()

function raw(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const c = new THREE.Color()
  c.r = (n >> 16) / 255
  c.g = ((n >> 8) & 255) / 255
  c.b = (n & 255) / 255
  return c
}

/** Many copies of one shape in two draw calls. */
export function Field({ geo, items, color, tone, ink = 0.04, wind = 0, lift = 0, squash = 1 }: FieldProps) {
  const fill = useRef<THREE.InstancedMesh>(null)
  const edge = useRef<THREE.InstancedMesh>(null)
  const material = useMemo(() => toonMaterial({ tone, wind }), [tone, wind])
  const outlineGeo = useMemo(() => hull(geo), [geo])

  useLayoutEffect(() => {
    items.forEach((item, i) => {
      dummy.position.set(item.x, item.y + lift * item.scale, item.z)
      dummy.rotation.set(0, item.turn, 0)
      dummy.scale.set(item.scale, item.scale * squash, item.scale)
      dummy.updateMatrix()
      fill.current!.setMatrixAt(i, dummy.matrix)
      fill.current!.setColorAt(i, raw(color(item)))
      edge.current?.setMatrixAt(i, dummy.matrix)
    })
    fill.current!.instanceMatrix.needsUpdate = true
    fill.current!.instanceColor!.needsUpdate = true
    if (edge.current) edge.current.instanceMatrix.needsUpdate = true
  }, [items, color, lift, squash])

  return (
    <>
      <instancedMesh ref={fill} args={[geo, material, items.length]} frustumCulled={false} />
      {ink > 0 && <instancedMesh ref={edge} args={[outlineGeo, line(ink, wind), items.length]} frustumCulled={false} />}
    </>
  )
}
