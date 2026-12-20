import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { fbm, seeded } from "../models/nature.js";
const { sin, cos, PI, exp } = Math,
  tau = 2 * PI;
// Height of the panorama's viewpoint, in world units.
const EYE = 3.7;
// Where walls and furniture meet the floor in hall.webp: [pixel column, pixel row].
const BASE = [
  [0, 557], [118, 557], [150, 547], [275, 543], [300, 524], [380, 518], [490, 512], [540, 520],
  [885, 524], [1220, 519], [1275, 512], [1370, 516], [1373, 525], [1379, 543], [1382, 551], [1560, 575], [1746, 583], [1749, 579], [1754, 562], [1758, 557], [1774, 557],
];
const HEARTH = 0.879;
function radius(u) {
  const x = u * 1774,
    i = Math.max(1, BASE.findIndex((b) => b[0] >= x)),
    [a, b] = [BASE[i - 1], BASE[i]];
  const row = T.MathUtils.mapLinear(x, a[0], b[0], a[1], b[1]);
  return EYE / Math.tan((row / 887 - 0.5) * PI);
}
// Stand the photograph's walls up at their real distance and project it from its
// own viewpoint, so perspective stays true while the camera moves.
function shell() {
  const wall = 20,
    rows = wall + 16,
    top = 9,
    pos = [],
    uv = [],
    shade = [],
    index = [];
  const columns = [...new Set([...Array.from({ length: 257 }, (_, i) => i / 256), ...BASE.map((b) => b[0] / 1774)])].sort((a, b) => a - b);
  columns.forEach((u, i) => {
    const R = radius(u),
      a = u * tau;
    for (let j = 0; j <= rows; j++) {
      const k = Math.max(0, (j - wall) / (rows - wall)),
        y = j <= wall ? (top * j) / wall : top + 5 * k,
        d = R * (1 - k) + 0.001;
      pos.push(sin(a) * d, y, -cos(a) * d);
      // The chimney's flanks were never photographed; leave it in shadow.
      shade.push(...Array(3).fill([[1361, 1380], [1748, 1755]].some(([from, to]) => u * 1774 > from && u * 1774 < to) ? 0.07 : 1));
      uv.push(u, 0.5 + Math.atan2(y - EYE, d) / PI);
      if (i && j) {
        const n = i * (rows + 1) + j,
          m = n - rows - 1;
        index.push(m - 1, n - 1, n, m - 1, n, m);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  geo.setIndex(index);
  return geo;
}
function canvas(size, draw) {
  const el = document.createElement("canvas");
  el.width = el.height = size;
  draw(el.getContext("2d"), size);
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
// Oak boards, six units of floor per tile.
const boards = (r) =>
  canvas(2048, (c, n) => {
    const count = 22,
      w = n / count;
    for (let i = 0; i < count; i++) {
      const start = r() * n;
      let y = start;
      while (y < start + n - 1) {
        const left = start + n - y,
          len = left < n * 0.62 ? left : n * (0.28 + r() * 0.3);
        const light = 17 + r() * 9,
          hue = 17 + r() * 7,
          seed = r() * 900;
        // Boards that cross the edge are drawn twice so the tile repeats.
        for (const top of [y, y - n]) {
          c.save();
          c.beginPath();
          c.rect(i * w, top, w, len);
          c.clip();
          c.fillStyle = `hsl(${hue} 56% ${light}%)`;
          c.fillRect(i * w, top, w, len);
          for (let g = 0; g < 46; g++) {
            const x0 = i * w + (g / 46) * w,
              tint = fbm(g * 0.7, seed, 3);
            c.strokeStyle = tint > 0.45 ? `hsl(${hue + 4} 60% ${light + 9}% / .3)` : `hsl(${hue - 4} 60% ${light * 0.45}% / .42)`;
            c.lineWidth = 0.6 + tint * 2.4;
            c.beginPath();
            for (let s = 0; s <= 14; s++) c.lineTo(x0 + (fbm(seed + s * 0.45, g * 0.09, 3) - 0.45) * w * 0.9, top + (s / 14) * len);
            c.stroke();
          }
          c.fillStyle = "#0a0301";
          c.fillRect(i * w, top, 2.5, len);
          c.fillRect(i * w, top, w, 3);
          c.restore();
        }
        y += len;
      }
    }
  });
// A round knitted rug: rings of stitches, diamonds and small firs.
const rug = () =>
  canvas(1024, (c, n) => {
    const h = n / 2,
      step = 6,
      wine = [110, 14, 26],
      cream = [226, 205, 168],
      pine = [24, 60, 42];
    c.translate(h, h);
    for (let ring = 2; ring < 84; ring++) {
      const R = ring * step,
        count = Math.round(R * 0.11) * 8;
      for (let i = 0; i < count; i++) {
        const f = ((i / count) * 24) % 1,
          d = Math.abs(f - 0.5) * 2;
        let dye = wine;
        if (ring > 81 || ring === 77 || ring === 58) dye = cream;
        else if (ring > 59 && ring < 76) {
          const k = (ring - 60) / 15;
          if (d < 0.75 * (1 - ((k * 3) % 1)) * (1.05 - k * 0.55) && k < 0.95) dye = cream;
        } else if (ring > 78) dye = pine;
        else if (ring > 50 && ring < 57 && Math.abs(ring - 53.5) / 4 + d < 0.95) dye = cream;
        const a = (i / count) * tau,
          v = 0.8 + fbm(i * 0.9, ring * 1.3, 2) * 0.5;
        c.save();
        c.rotate(a);
        c.translate(0, R);
        c.fillStyle = `rgb(${dye.map((q) => q * 0.42 * v)})`;
        c.fillRect(-4, -3, 8, 7);
        c.fillStyle = `rgb(${dye.map((q) => q * v)})`;
        for (const s of [-1, 1]) {
          c.beginPath();
          c.ellipse(s * 1.5, 0, 1.5, 3.3, -s * 0.5, 0, tau);
          c.fill();
        }
        c.restore();
      }
    }
  });
// Soft, grazing reflections laid over the boards.
const polish = {
  name: "PolishedBoards",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: `
uniform mat4 textureMatrix; varying vec4 vAt; varying vec3 vWorld;
void main(){ vAt=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `
uniform sampler2D tDiffuse; varying vec4 vAt; varying vec3 vWorld;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
 vec2 at=vAt.xy/vAt.w;
 vec3 eye=cameraPosition-vWorld; float far=length(eye);
 float graze=pow(1.-clamp(eye.y/far,0.,1.),2.6);
 float board=hash(vec2(floor(vWorld.x/(6./22.)),3.));
 at.x+=(board-.5)*.012;
 float turn=hash(gl_FragCoord.xy); vec3 sum=vec3(0.); float all=0.;
 for(int i=0;i<14;i++){ float k=(float(i)+turn)/14.; float a=float(i)*2.4+turn*6.28;
  float w=1.-k*.8; sum+=min(texture2D(tDiffuse,at+vec2(cos(a)*.016,sin(a)*.05)*k).rgb,vec3(1.6))*w; all+=w; }
 gl_FragColor=vec4(sum/all*(.05+.62*graze)*(.75+.5*board),1.);
 #include <colorspace_fragment>
}`,
};
export function createHall({ room, photo, renderer, add, glow, light }) {
  const r = seeded(11),
    uniforms = { wake: { value: 0 }, flicker: { value: 1 }, time: { value: 0 } };
  // Everything that belongs to the photograph turns together.
  const stage = add(room, new T.Group());
  const material = new T.MeshBasicMaterial({ map: photo, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = ("uniform float wake,flicker,time;\nfloat hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n" + shader.fragmentShader).replace(
      "#include <map_fragment>",
      `
 vec2 at=vMapUv;
 // Let the photographed flames lick upward.
 vec2 f=(at-vec2(.8835,.41))/vec2(.03,.088);
 float flame=smoothstep(1.,.7,abs(f.x))*smoothstep(.28,.5,f.y)*smoothstep(1.,.75,f.y);
 at.x+=flame*f.y*.0042*(sin(f.y*7.-time*9.)+.6*sin(f.y*13.-time*14.+f.x*4.));
 at.y-=flame*.0075*(sin(time*7.3+f.x*9.)+.5*sin(time*12.1+f.x*17.));
 diffuseColor*=texture2D(map,at);
 float heat=smoothstep(-.01,.05,diffuseColor.r-diffuseColor.b);
 float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
 // Lamps wake outward from the hearth as the tree is dressed.
 float gap=abs(fract(vMapUv.x-${HEARTH}+.5)-.5)*(1.-.8*smoothstep(.72,1.,vMapUv.y));
 float front=mix(.1,.66,wake);
 float on=1.-smoothstep(front-.1,front+.02,gap);
 vec3 unlit=mix(diffuseColor.rgb*.5,vec3(.42,.45,.62)*lum*.6,.4);
 vec3 warm=diffuseColor.rgb*mix(1.,flicker,exp(-gap*14.));
 diffuseColor.rgb=mix(mix(unlit,warm,on),diffuseColor.rgb,1.-heat);
 // Snow keeps falling behind the glass.
 float glass=smoothstep(.01,.05,diffuseColor.b-diffuseColor.r)*smoothstep(.413,.43,vMapUv.y)*smoothstep(.2,.1,lum);
 for(int i=0;i<2;i++){ float s=1.+float(i)*.7;
  vec2 p=vec2(vMapUv.x*150.*s+sin(time*.4+vMapUv.y*30.)*.4,vMapUv.y*75.*s+time*(1.1+.3*float(i)));
  vec2 q=floor(p); float h=hash(q+float(i)*31.);
  vec2 d=fract(p)-vec2(.25+.5*h,.25+.5*fract(h*37.));
  diffuseColor.rgb+=glass*step(.62,h)*smoothstep(.13,.03,length(d))*vec3(.5,.6,.8)*(.35+.5*fract(h*91.)); }`,
    );
  };
  add(stage, new T.Mesh(shell(), material));
  const oak = boards(r);
  oak.wrapS = oak.wrapT = T.RepeatWrapping;
  oak.repeat.setScalar(30 / 6);
  const floor = add(room, new T.Mesh(new T.PlaneGeometry(30, 30), new T.MeshStandardMaterial({ map: oak, bumpMap: oak, bumpScale: 1.2, roughness: 0.62 })));
  const mirror = add(room, new Reflector(new T.PlaneGeometry(30, 30), { shader: polish, textureWidth: light ? 384 : 768, textureHeight: light ? 384 : 768, multisample: 0, clipBias: 0.002 }), 0, 0.005, 0);
  Object.assign(mirror.material, { transparent: true, blending: T.AdditiveBlending, depthWrite: false });
  const carpet = add(room, new T.Mesh(new T.CircleGeometry(3.05, 96), new T.MeshStandardMaterial({ map: rug(), roughness: 1 })), 0, 0.02, 0);
  for (const flat of [floor, mirror, carpet]) flat.rotation.x = -PI / 2;
  floor.receiveShadow = carpet.receiveShadow = true;
  // The photograph also lights and reflects in everything standing in the hall.
  const pmrem = new T.PMREMGenerator(renderer);
  room.environment = pmrem.fromEquirectangular(photo).texture;
  pmrem.dispose();
  const a = HEARTH * tau,
    out = radius(HEARTH) - 0.5;
  const fire = add(stage, new T.SpotLight(0xff8a3c, 1, 0, 1.05, 0.7, 1.6), sin(a) * out, 1.5, -cos(a) * out);
  fire.target.position.set(0, 1.4, 0);
  stage.add(fire.target);
  fire.castShadow = true;
  fire.shadow.mapSize.set(1024, 1024);
  fire.shadow.radius = 5;
  fire.shadow.normalBias = 0.04;
  Object.assign(fire.shadow.camera, { near: 1, far: 18 });
  const embers = Array.from({ length: 12 }, (_, i) => Object.assign(glow(stage, 0, 0, 0, 0.07, 0xff7a22), { seed: r(), lane: i }));
  const tree = add(room, new T.PointLight(0xffb765, 0, 9, 1.5), 0, 1.7, 0);
  const top = add(room, new T.DirectionalLight(0xffd9a8, 0), 3, 7, 6);
  const sky = add(room, new T.HemisphereLight(0x8fa4d8, 0x6b3a1c, 1));
  let facing = 0.69;
  return {
    mirror,
    // World position in front of a column of the photograph.
    at(u, d, out) {
      const b = (u - facing) * tau;
      return out.set(sin(b) * d, 0, -cos(b) * d);
    },
    // Distance from the tree to the wall in this direction.
    reach(x, z) {
      const u = Math.atan2(x, -z) / tau + facing;
      return Math.min(...[-0.02, 0, 0.02].map((s) => radius((((u + s) % 1) + 1) % 1)));
    },
    turn(aspect) {
      // Wide screens show both the moon and the hearth; tall ones face the window.
      const u = (facing = aspect < 0.8 ? 0.64 : 0.69);
      stage.rotation.y = u * tau;
      room.environmentRotation.y = (u - 0.25) * tau;
      return room.environmentRotation;
    },
    update(time, cheer) {
      const flicker = 1 + 0.1 * sin(time * 9.1) * sin(time * 5.3) + 0.07 * sin(time * 17.7);
      uniforms.time.value = time;
      uniforms.wake.value = cheer;
      uniforms.flicker.value = 0.95 + (flicker - 1) * 1.6;
      fire.intensity = 62 * flicker;
      tree.intensity = 15 * cheer;
      top.intensity = 0.5 + 0.9 * cheer;
      sky.intensity = 0.75 + 0.15 * cheer;
      room.environmentIntensity = 0.3 + 0.7 * cheer;
      for (const e of embers) {
        const t = (time * (0.16 + e.seed * 0.12) + e.seed * 9) % 1,
          b = a + (e.lane / 11 - 0.5) * 0.13 + 0.02 * sin(time * 2 + e.seed * 40);
        e.position.set(sin(b) * (out + 0.3), 0.75 + t * 1.3, -cos(b) * (out + 0.3));
        e.material.opacity = sin(PI * t) * 0.9;
      }
    },
  };
}
