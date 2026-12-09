import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "./GalaxyParticles.logic";

export const useBackgroundStarsView = ({ color }: { color: string }) => {
   const mesh = useMemo(() => {
      const count = 4000
      const pos = new Float32Array(count * 3)
      const rand = mulberry32(12345)
      for (let i = 0; i < count; i++) {
         const theta = rand() * Math.PI * 2
         const phi = Math.acos(2 * rand() - 1)
         const r = 40 + rand() * 20
         pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
         pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
         pos[i * 3 + 2] = r * Math.cos(phi)
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      const mat = new THREE.PointsMaterial({
         color, size: 0.055, sizeAttenuation: true,
         transparent: true, opacity: 0.7, depthWrite: false,
      })
      return new THREE.Points(geo, mat)
   }, [])

   useEffect(() => {
      mesh.material.color.set(color)
   }, [color, mesh])

   useEffect(() => () => {
      mesh.geometry.dispose()
      mesh.material.dispose()
   }, [mesh])

   return mesh
}
