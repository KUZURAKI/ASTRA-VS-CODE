import * as THREE from "three";

interface GPUComputeVar {
   simMat: THREE.ShaderMaterial
   mesh: THREE.Mesh
   rtA: THREE.WebGLRenderTarget
   rtB: THREE.WebGLRenderTarget
}

export class GPUCompute {

   w: number
   h: number
   gl: THREE.WebGLRenderer
   vars: Record<string, GPUComputeVar>
   _geo: THREE.PlaneGeometry
   _cam: THREE.OrthographicCamera
   _scene: THREE.Scene

   constructor(w: number, h: number, renderer: THREE.WebGLRenderer) {
      this.w = w
      this.h = h
      this.gl = renderer
      this.vars = {}
      this._geo = new THREE.PlaneGeometry(2, 2)
      this._cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
      this._scene = new THREE.Scene()
   }

   _rt() {
      return new THREE.WebGLRenderTarget(this.w, this.h, {
         wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping,
         minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
         format: THREE.RGBAFormat, type: THREE.FloatType,
         depthBuffer: false, stencilBuffer: false,
      })
   }

   addVar(name: string, fragShader: string, initTex: THREE.Texture) {
      const simMat = new THREE.ShaderMaterial({
         uniforms: {
            uPosition: { value: initTex },
            uData: { value: null },
            uDelta: { value: 0 },
            uTime: { value: 0 },
         },
         vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,1.0); }`,
         fragmentShader: fragShader,
      })
      const rtA = this._rt(), rtB = this._rt()
      const blit = new THREE.Mesh(this._geo, new THREE.MeshBasicMaterial({ map: initTex }))
      this._scene.add(blit)
      this.gl.setRenderTarget(rtA); this.gl.render(this._scene, this._cam)
      this._scene.remove(blit); blit.material.dispose()
      this.gl.setRenderTarget(null)
      this.vars[name] = { simMat, mesh: new THREE.Mesh(this._geo, simMat), rtA, rtB }
      return this.vars[name]
   }

   compute(name: string, time: number, delta: number, dataTex: THREE.Texture | null) {
      const v = this.vars[name]
      v.simMat.uniforms.uTime.value = time
      v.simMat.uniforms.uDelta.value = delta
      v.simMat.uniforms.uData.value = dataTex
      const tmp = v.rtA; v.rtA = v.rtB; v.rtB = tmp
      v.simMat.uniforms.uPosition.value = v.rtB.texture
      this._scene.add(v.mesh)
      this.gl.setRenderTarget(v.rtA); this.gl.render(this._scene, this._cam)
      this._scene.remove(v.mesh)
      this.gl.setRenderTarget(null)
      return v.rtA.texture
   }

   dispose() {
      Object.values(this.vars).forEach(v => {
         v.rtA.dispose()
         v.rtB.dispose()
         v.simMat.dispose()
      })
      this._geo.dispose()
   }
}
