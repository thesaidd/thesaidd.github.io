// Görüntü işleme: ton eşleme, gren, kenar karartma, korku bozulması.
import * as THREE from '../vendor/three.module.min.js';
export class Fx {
  constructor(renderer) {
    this.half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'); this.r = renderer; this.rt = null; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene();
    this.u = { tD: { value: null }, t: { value: 0 }, fear: { value: 0 }, bright: { value: 1 }, flash: { value: 0 }, tint: { value: new THREE.Color(0, 0, 0) }, asp: { value: 1 } };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
      varying vec2 v;uniform sampler2D tD;uniform float t,fear,bright,flash,asp;uniform vec3 tint;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){
        vec2 c=v-.5;float d=dot(c,c);vec2 uv=v+c*d*.06;
        uv.x+=sin(uv.y*34.+t*9.)*.0016*fear+(h(vec2(floor(uv.y*90.),floor(t*20.)))-.5)*.006*max(0.,fear-.65);
        float ca=.0012+.005*fear*d*4.;vec3 k=vec3(texture2D(tD,uv+c*ca).r,texture2D(tD,uv).g,texture2D(tD,uv-c*ca).b);
        k=aces(k*1.25*bright);float l=dot(k,vec3(.3,.59,.11));k=mix(k,vec3(l),.16+fear*.3);k=mix(k*vec3(.9,1.,1.07),k*vec3(1.05,1.,.93),smoothstep(.05,.5,l));
        k=pow(k,vec3(1./2.2));k*=1.-smoothstep(.1,.62,d*(1.05+fear*.35+.08*fear*sin(t*6.)))*.92;
        k+=(h(v*vec2(1920.,1080.)*.7+fract(t)*91.)-.5)*(.055+.05*fear);k=mix(k,vec3(.82,.92,1.),flash);k+=tint;gl_FragColor=vec4(k,1.);}` })));
  }
  size(w, h) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: this.half ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: this.samples || 0, depthBuffer: true }); this.u.tD.value = this.rt.texture; this.u.asp.value = w / h; }
  render(scene, cam) { const r = this.r; r.setRenderTarget(this.rt); r.render(scene, cam); r.setRenderTarget(null); r.render(this.scene, this.cam); }
}
