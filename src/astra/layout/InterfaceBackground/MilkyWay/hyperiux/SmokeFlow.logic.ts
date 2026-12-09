import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SMOKE_CFG } from "./GalaxyConfig.type";
import { GPUCompute } from "./GalaxyCompute.logic";
import { buildSmokeGeo, buildSmokeTextures } from "./GalaxyParticles.logic";
import { SMOKE_FRAG, SMOKE_SIM_FRAG, SMOKE_VERT } from "./GalaxyShaders";
import type { GalaxyParticleProps } from "./GalaxyLayers.type";

export const useSmokeFlowView = ({ particleSize, coreColor, accentColor, outerColor, rotationSpeed }: GalaxyParticleProps) => {
   const gl = useThree((state) => state.gl)
   const dpr = useThree((state) => state.viewport.dpr)
   const gpuRef = useRef<GPUCompute | null>(null)
   const matRef = useRef<THREE.ShaderMaterial | null>(null)
   const dataRef = useRef<THREE.Texture | null>(null)
   const reduceMotionRef = useRef(
      typeof window !== 'undefined' &&
         window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
   )
   const { geo, posTex, dataTex } = useMemo(() => {
      const { posTex, dataTex } = buildSmokeTextures(SMOKE_CFG)
      const geo = buildSmokeGeo(SMOKE_CFG)
      return { geo, posTex, dataTex }
   }, [])

   const mat = useMemo(() => new THREE.ShaderMaterial({
      uniforms: {
         uPosition: { value: posTex },
         uPixelRatio: { value: 1 },
         uTime: { value: 0 },
         uParticleSize: { value: particleSize },
         uCoreColor: { value: new THREE.Color(coreColor) },
         uAccentColor: { value: new THREE.Color(accentColor) },
         uOuterColor: { value: new THREE.Color(outerColor) },
      },
      vertexShader: SMOKE_VERT,
      fragmentShader: SMOKE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
   }), [posTex])

   useEffect(() => {
      mat.uniforms.uPixelRatio.value = dpr
      mat.uniforms.uParticleSize.value = particleSize
      mat.uniforms.uCoreColor.value.set(coreColor)
      mat.uniforms.uAccentColor.value.set(accentColor)
      mat.uniforms.uOuterColor.value.set(outerColor)
   }, [accentColor, coreColor, dpr, mat, outerColor, particleSize])

   useEffect(() => {
      const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!mq) return
      const onChange = (event: MediaQueryListEvent) => {
         reduceMotionRef.current = event.matches
      }
      reduceMotionRef.current = mq.matches
      mq.addEventListener?.('change', onChange)
      return () => mq.removeEventListener?.('change', onChange)
   }, [])

   useEffect(() => {
      const gpu = new GPUCompute(SMOKE_CFG.texSize, SMOKE_CFG.texSize, gl)
      gpu.addVar('smokePos', SMOKE_SIM_FRAG, posTex)
      gpuRef.current = gpu
      matRef.current = mat
      dataRef.current = dataTex

      return () => {
         gpu.dispose()
         posTex.dispose()
         dataTex.dispose()
         geo.dispose()
         mat.dispose()
         gpuRef.current = null
         dataRef.current = null
         matRef.current = null
      }
   }, [gl, posTex, dataTex, geo, mat])

   useFrame((state, rawDelta) => {
      if (reduceMotionRef.current) return

      const gpu = gpuRef.current
      const material = matRef.current
      if (!gpu || !material) return
      const dt = Math.min(rawDelta, 0.05) * Math.max(rotationSpeed, 0)
      const tex = gpu.compute('smokePos', state.clock.elapsedTime, dt, dataRef.current)
      material.uniforms.uPosition.value = tex
      material.uniforms.uTime.value = state.clock.elapsedTime
   })

   return { geo, mat }
}
