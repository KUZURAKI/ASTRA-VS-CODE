import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { CFG } from "./GalaxyConfig.type";
import { GPUCompute } from "./GalaxyCompute.logic";
import { buildGeo, buildTextures } from "./GalaxyParticles.logic";
import { PARTICLE_FRAG, PARTICLE_VERT, SIM_FRAG } from "./GalaxyShaders";
import type { MilkyWayParticleProps } from "./GalaxyLayers.type";

export const useMilkyWayParticleView = ({ particleSize, coreColor, accentColor, outerColor, rotationSpeed, texSize = CFG.texSize }: MilkyWayParticleProps) => {
   const gl = useThree((state) => state.gl)
   const dpr = useThree((state) => state.viewport.dpr)
   const groupRef = useRef<THREE.Group | null>(null)
   const gpuRef = useRef<GPUCompute | null>(null)
   const matRef = useRef<THREE.ShaderMaterial | null>(null)
   const dataRef = useRef<THREE.Texture | null>(null)
   const reduceMotionRef = useRef(
      typeof window !== 'undefined' &&
         window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
   )
   const { geo, posTex, dataTex } = useMemo(() => {
      const cfg = { ...CFG, texSize }
      const { posTex, dataTex } = buildTextures(cfg)
      const geo = buildGeo(cfg)
      return { geo, posTex, dataTex }
   }, [texSize])

   const mat = useMemo(() => new THREE.ShaderMaterial({
      uniforms: {
         uPosition: { value: posTex },
         uPixelRatio: { value: 1 },
         uParticleSize: { value: particleSize },
         uCoreColor: { value: new THREE.Color(coreColor) },
         uAccentColor: { value: new THREE.Color(accentColor) },
         uOuterColor: { value: new THREE.Color(outerColor) },
      },
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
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
      const gpu = new GPUCompute(texSize, texSize, gl)
      gpu.addVar('pos', SIM_FRAG, posTex)
      gpuRef.current = gpu
      dataRef.current = dataTex
      matRef.current = mat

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
   }, [gl, texSize, posTex, dataTex, geo, mat])

   useFrame((state, rawDelta) => {
      if (reduceMotionRef.current) return

      const gpu = gpuRef.current
      const material = matRef.current
      if (!gpu || !material) return
      const dt = Math.min(rawDelta, 0.05) * Math.max(rotationSpeed, 0)
      const tex = gpu.compute('pos', state.clock.elapsedTime, dt, dataRef.current)
      material.uniforms.uPosition.value = tex
   })

   return { groupRef, geo, mat }
}
