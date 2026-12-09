import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { GalaxyMouseGroupProps } from "./GalaxyLayers.type";

const { degToRad } = THREE.MathUtils;

const GALAXY_BASE_ROT: [number, number, number] = [degToRad(110), degToRad(-10), degToRad(0)]
const GALAXY_POSITION: [number, number, number] = [-3.45, 2.7, 0]

const MOUSE_TILT = { x: 0.1, y: 0.12, z: 0.03 }

const MOUSE_LERP_LAMBDA = 1

export const useGalaxyMouseGroupView = ({ mouseInfluence, rotation, rotationSpeed }: Omit<GalaxyMouseGroupProps, "children">) => {
   const groupRef = useRef<THREE.Group | null>(null)
   const mouseRef = useRef({ x: 0, y: 0 })
   const smoothRef = useRef({ x: 0, y: 0 })
   const autoRotationRef = useRef(GALAXY_BASE_ROT[2])
   const reduceMotionRef = useRef(
      typeof window !== 'undefined' &&
         window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
   )

   useEffect(() => {
      const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!mq) return

      const onChange = (event: MediaQueryListEvent) => {
         reduceMotionRef.current = event.matches
         if (event.matches && groupRef.current) {
            groupRef.current.rotation.set(
               GALAXY_BASE_ROT[0],
               GALAXY_BASE_ROT[1],
               GALAXY_BASE_ROT[2]
            )
            smoothRef.current.x = 0
            smoothRef.current.y = 0
         }
      }

      reduceMotionRef.current = mq.matches
      mq.addEventListener?.('change', onChange)
      return () => mq.removeEventListener?.('change', onChange)
   }, [])

   useEffect(() => {
      const onMove = (e: MouseEvent) => {
         if (reduceMotionRef.current) return
         const w = window.innerWidth || 1
         const h = window.innerHeight || 1
         mouseRef.current.x = (e.clientX / w) * 2 - 1
         mouseRef.current.y = (e.clientY / h) * 2 - 1
      }
      if (!mouseInfluence) return
      window.addEventListener('mousemove', onMove, { passive: true })
      return () => window.removeEventListener('mousemove', onMove)
   }, [mouseInfluence])

   useFrame((_, dt) => {
      const g = groupRef.current
      if (!g) return

      if (reduceMotionRef.current) {
         g.rotation.set(
            GALAXY_BASE_ROT[0],
            GALAXY_BASE_ROT[1],
            autoRotationRef.current
         )
         return
      }

      const m = mouseRef.current
      const s = smoothRef.current
      const t = 1 - Math.exp(-MOUSE_LERP_LAMBDA * dt)
      s.x = THREE.MathUtils.lerp(s.x, m.x, t)
      s.y = THREE.MathUtils.lerp(s.y, m.y, t)
      autoRotationRef.current += dt * rotationSpeed * 0.18
      const mouseRotation = mouseInfluence ? rotation : 0
      g.rotation.x = GALAXY_BASE_ROT[0] - s.y * MOUSE_TILT.x * mouseRotation
      g.rotation.y = GALAXY_BASE_ROT[1] - s.x * MOUSE_TILT.y * mouseRotation
      g.rotation.z = autoRotationRef.current + s.x * s.y * MOUSE_TILT.z * mouseRotation
   })

   return { groupRef, position: GALAXY_POSITION, baseRotation: GALAXY_BASE_ROT }
}
