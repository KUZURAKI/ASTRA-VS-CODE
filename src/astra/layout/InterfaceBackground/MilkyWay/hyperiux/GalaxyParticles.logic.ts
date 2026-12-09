import * as THREE from "three";
import type { CFG, SMOKE_CFG } from "./GalaxyConfig.type";

export function mulberry32(seed: number) {
   let t = seed >>> 0
   return () => {
      t += 0x6D2B79F5
      let r = Math.imul(t ^ (t >>> 15), 1 | t)
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296
   }
}

export function buildTextures(cfg: typeof CFG) {
   const { texSize: S, maxRadius, holeRadius, holeEdgeBand, arms, spiralTightness, armWidth,
      diskHeight, coreRadius, coreHeight, seed } = cfg

   const total = S * S
   const posArr = new Float32Array(total * 4)
   const dataArr = new Float32Array(total * 4)

   const rand = mulberry32(seed)

   for (let i = 0; i < total; i++) {
      const r0 = rand()
      let r, inBulge = false
      if (r0 < 0.18) {
         r = Math.abs(rand() + rand() + rand() - 1.5) * coreRadius * 1.1
         inBulge = true
      } else {
         r = -Math.log(1.0 - rand() * 0.9999) * (maxRadius * 0.35)
         r = Math.min(r, maxRadius)
      }

      let inHoleEdge = false
      if (r < holeRadius) {
         r = holeRadius + rand() * holeEdgeBand
         inBulge = false
         inHoleEdge = true
      }
      const radiusFrac = Math.min(r / maxRadius, 1.0)
      const armIdx = Math.floor(rand() * arms)
      const armBase = (armIdx / arms) * Math.PI * 2

      let g = rand() + rand() + rand()
      g = (g / 3 - 0.5) * 2.0
      const scatter = armWidth * r * (inBulge ? 3.0 : 1.0)

      const theta = inHoleEdge
         ? (rand() * Math.PI * 2 + g * (armWidth * holeRadius * 3.0))
         : (armBase + r * spiralTightness + g * scatter)

      let gz = rand() + rand() + rand()
      gz = (gz / 3 - 0.5) * 2.0
      const zScale = inBulge ? coreHeight : diskHeight * (0.5 + radiusFrac * 0.5)
      const z = gz * zScale

      const x = r * Math.cos(theta)
      const y = r * Math.sin(theta)
      posArr[i * 4] = x
      posArr[i * 4 + 1] = y
      posArr[i * 4 + 2] = z
      posArr[i * 4 + 3] = rand()
      const orbSpeed = inBulge ? 0.55 + rand() * 0.15 : 0.30 + radiusFrac * 0.22 + rand() * 0.08
      dataArr[i * 4] = radiusFrac
      dataArr[i * 4 + 1] = rand()
      dataArr[i * 4 + 2] = orbSpeed
      dataArr[i * 4 + 3] = armIdx / arms
   }

   const mkTex = (arr: Float32Array) => {
      const t = new THREE.DataTexture(arr, S, S, THREE.RGBAFormat, THREE.FloatType)
      t.needsUpdate = true
      t.minFilter = t.magFilter = THREE.NearestFilter
      return t
   }

   return { posTex: mkTex(posArr), dataTex: mkTex(dataArr) }
}

export function buildGeo(cfg: typeof CFG) {
   const { texSize: S, maxRadius, holeRadius, coreRadius, seed } = cfg
   const count = S * S
   const refs = new Float32Array(count * 2)
   const rfrac = new Float32Array(count)
   const seeds = new Float32Array(count)
   const colors = new Float32Array(count)
   const rand = mulberry32(seed + 99)

   for (let i = 0; i < count; i++) {
      refs[i * 2] = ((i % S) + 0.5) / S
      refs[i * 2 + 1] = (Math.floor(i / S) + 0.5) / S
      const r0 = rand()
      let r
      if (r0 < 0.18) {
         r = Math.abs(rand() + rand() + rand() - 1.5) * coreRadius * 1.1
      } else {
         r = -Math.log(1.0 - rand() * 0.9999) * (maxRadius * 0.35)
         r = Math.min(r, maxRadius)
      }
      if (r < holeRadius) {
         r = holeRadius + rand() * 0.06
      }
      rfrac[i] = Math.min(r / maxRadius, 1.0)
      seeds[i] = rand()
      colors[i] = rand()
   }

   const geo = new THREE.BufferGeometry()
   geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
   geo.setAttribute('aRef', new THREE.BufferAttribute(refs, 2))
   geo.setAttribute('aRadiusFrac', new THREE.BufferAttribute(rfrac, 1))
   geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
   geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 1))
   return geo
}

export function buildSmokeTextures(cfg: typeof SMOKE_CFG) {
   const S = cfg.texSize
   const total = S * S
   const posArr = new Float32Array(total * 4)
   const dataArr = new Float32Array(total * 4)
   const rand = mulberry32(cfg.seed)

   for (let i = 0; i < total; i++) {
      let r = -Math.log(1.0 - rand() * 0.9999) * (cfg.maxRadius * 0.34)
      r = Math.min(r, cfg.maxRadius)
      let inHoleEdge = false
      if (r < cfg.holeRadius) {
         r = cfg.holeRadius + rand() * cfg.holeEdgeBand
         inHoleEdge = true
      }
      const radiusFrac = Math.min(r / cfg.maxRadius, 1.0)

      const armIdx = Math.floor(rand() * cfg.arms)
      const armBase = (armIdx / cfg.arms) * Math.PI * 2
      let g = rand() + rand() + rand()
      g = (g / 3 - 0.5) * 2.0
      const scatter = cfg.armWidth * r
      const theta = inHoleEdge
         ? (rand() * Math.PI * 2 + g * (cfg.armWidth * cfg.holeRadius * 2.0))
         : (armBase + r * cfg.spiralTightness + g * scatter)
      let gz = rand() + rand() + rand()
      gz = (gz / 3 - 0.5) * 2.0
      const z = gz * cfg.diskHeight * (0.6 + radiusFrac * 0.4)
      posArr[i * 4] = r * Math.cos(theta)
      posArr[i * 4 + 1] = r * Math.sin(theta)
      posArr[i * 4 + 2] = z
      posArr[i * 4 + 3] = rand()
      const orbSpeed = cfg.orbSpeedBase + radiusFrac * 0.08 + rand() * 0.04
      dataArr[i * 4] = radiusFrac
      dataArr[i * 4 + 1] = rand()
      dataArr[i * 4 + 2] = orbSpeed
      dataArr[i * 4 + 3] = armIdx / cfg.arms
   }

   const mkTex = (arr: Float32Array) => {
      const t = new THREE.DataTexture(arr, S, S, THREE.RGBAFormat, THREE.FloatType)
      t.needsUpdate = true
      t.minFilter = t.magFilter = THREE.NearestFilter
      return t
   }
   return { posTex: mkTex(posArr), dataTex: mkTex(dataArr) }
}

export function buildSmokeGeo(cfg: typeof SMOKE_CFG) {
   const S = cfg.texSize
   const count = S * S
   const refs = new Float32Array(count * 2)
   const rfrac = new Float32Array(count)
   const seeds = new Float32Array(count)
   const rand = mulberry32(cfg.seed + 200)

   for (let i = 0; i < count; i++) {
      refs[i * 2] = ((i % S) + 0.5) / S
      refs[i * 2 + 1] = (Math.floor(i / S) + 0.5) / S
      let r = -Math.log(1.0 - rand() * 0.9999) * (cfg.maxRadius * 0.34)
      r = Math.min(r, cfg.maxRadius)
      if (r < cfg.holeRadius) {
         r = cfg.holeRadius + rand() * cfg.holeEdgeBand
      }
      rfrac[i] = Math.min(r / cfg.maxRadius, 1.0)
      seeds[i] = rand()
   }

   const geo = new THREE.BufferGeometry()
   geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
   geo.setAttribute('aRef', new THREE.BufferAttribute(refs, 2))
   geo.setAttribute('aRadiusFrac', new THREE.BufferAttribute(rfrac, 1))
   geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
   return geo
}

export const GALAXY_PARTICLE_ROTATION: [number, number, number] = [
   THREE.MathUtils.degToRad(40), 0, THREE.MathUtils.degToRad(-5),
];
