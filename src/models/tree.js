import * as T from "three";
import { seeded } from "./nature.js";
const { sin, cos, PI, hypot, floor } = Math,
  tau = 2 * PI,
  LAMPS = 620;
const greens = [0x061c12, 0x0d3019, 0x1a4a27, 0x2f6a38, 0x5c8a4b].map((c) => new T.Color(c));
// Fairy lights wind up the tree; each one also warms the needles around it.
function strand() {
  return Array.from({ length: LAMPS }, (_, i) => {
    const t = i / LAMPS,
      a = t * tau * 12,
      y = 0.66 + t * 3.72 + 0.08 * sin(5 * a),
      R = (4.56 - y) * 0.4 + 0.05 + 0.05 * sin(i * 1.9);
    return { t, x: R * cos(a), y, z: R * sin(a) };
  });
}
export function createTree({ parent, trunk, light }) {
  const r = seeded(24),
    lamps = strand(),
    cell = 0.22,
    grid = new Map(),
    key = (x, y, z) => floor(x / cell) + 512 * floor(y / cell) + 262144 * floor(z / cell);
  for (const l of lamps)
    for (const i of [-1, 0, 1])
      for (const j of [-1, 0, 1])
        for (const k of [-1, 0, 1]) {
          const id = key(l.x + i * cell, l.y + j * cell, l.z + k * cell);
          if (!grid.has(id)) grid.set(id, []);
          grid.get(id).push(l);
        }
  const tufts = light ? 6 : 9,
    width = light ? 0.0115 : 0.0085;
  const position = [],
    color = [],
    normal = [],
    lampLight = [];
  function needle(x, y, z, a, len, dy, c, half, depth) {
    const u = sin(a) * half,
      v = cos(a) * half,
      tx = x + cos(a) * len,
      ty = y + dy,
      tz = z + sin(a) * len;
    position.push(x - u, y, z + v, x + u, y, z - v, tx, ty, tz);
    let near = 0,
      rank = 0;
    for (const l of grid.get(key(tx, ty, tz)) ?? []) {
      const g = Math.max(0, 1 - hypot(l.x - tx, l.y - ty, l.z - tz) / 0.22) ** 2;
      near += g;
      if (g > 0) rank = l.t;
    }
    // Round the normals outward so the whole bough catches light, not each needle.
    const out = hypot(tx, tz) || 1,
      n = new T.Vector3((tx / out) * 0.8 + cos(a) * 0.5, 0.45 + dy * 2, (tz / out) * 0.8 + sin(a) * 0.5).normalize();
    for (let i = 0; i < 3; i++) {
      const q = depth * (i === 2 ? 1.25 : 0.8);
      color.push(c.r * q, c.g * q, c.b * q);
      normal.push(n.x, n.y, n.z);
      lampLight.push(i === 2 ? near : near * 0.6, rank);
    }
  }
  for (let i = 0; i < 34; i++) {
    const y = 0.6 + i * 0.114,
      R = (4.54 - y) * 0.4;
    for (let j = 0; j < 9 + R * 15; j++) {
      const a = j * 2.4 + i * 1.82 + r() * 0.3,
        L = R * (0.74 + r() * 0.42 + 0.1 * sin(i * 1.9)),
        sag = 0.24 + r() * 0.14;
      for (let k = 0; k < 14; k++) {
        const t = k / 14,
          x = cos(a) * L * t,
          z = sin(a) * L * t,
          h = y - sag * L ** 0.6 * t + 0.2 * t ** 4;
        // Boughs are dark near the trunk and fresh at the tips.
        const depth = 0.22 + 0.95 * t * t;
        for (const side of [-1, 1]) {
          const b = a + side * (0.35 + r() * 0.7),
            l = (0.1 + 0.17 * R) * (1 - 0.55 * t),
            tint = Math.min(3, floor(t * 2.3 + r() * 1.5));
          needle(x, h, z, b, l, 0.06, greens[tint], 0.022, depth);
          for (let n = 0; n < tufts; n++) {
            const f = n / tufts;
            needle(
              x + cos(b) * l * f,
              h + 0.06 * f,
              z + sin(b) * l * f,
              b + (r() - 0.5) * 2.5,
              0.05 + r() * 0.085,
              (r() - 0.25) * 0.11,
              greens[Math.min(4, tint + (r() < 0.2 ? 1 : 0))],
              width,
              depth,
            );
          }
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  geo.setAttribute("lamp", new T.Float32BufferAttribute(lampLight, 2));
  const uniforms = { cheer: { value: 0 }, time: { value: 0 }, scale: { value: 1 } };
  const needles = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  needles.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = ("attribute vec2 lamp; varying vec2 vLamp;\n" + shader.vertexShader).replace("#include <begin_vertex>", "#include <begin_vertex>\nvLamp=lamp;");
    shader.fragmentShader = ("uniform float cheer; varying vec2 vLamp;\n" + shader.fragmentShader)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);")
      .replace(
        "#include <emissivemap_fragment>",
        "float lampOn=smoothstep(vLamp.y,vLamp.y+.12,cheer*1.15);\ntotalEmissiveRadiance+=vLamp.x*lampOn*vec3(1.,.6,.22)*(diffuseColor.rgb*1.9+.02);",
      );
  };
  parent.add(new T.Mesh(geo, needles));
  const wood = new T.Mesh(new T.CylinderGeometry(0.05, 0.17, 4, 10), trunk);
  wood.position.y = 2;
  parent.add(wood);
  // A plain cone stands in for the needles when shadows are drawn.
  const caster = new T.Mesh(new T.ConeGeometry(1.5, 4.1, 24), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  caster.position.y = 2.6;
  caster.castShadow = true;
  parent.add(caster);
  const sparks = new T.BufferGeometry();
  sparks.setAttribute("position", new T.Float32BufferAttribute(lamps.flatMap((l) => [l.x * 1.02, l.y, l.z * 1.02]), 3));
  sparks.setAttribute("rank", new T.Float32BufferAttribute(lamps.map((l) => l.t), 1));
  parent.add(
    new T.Points(
      sparks,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
attribute float rank; uniform float cheer,time,scale; varying float vOn;
void main(){ float i=rank*${LAMPS}.; float big=step(.5,fract(i*.2));
 vOn=smoothstep(rank,rank+.12,cheer*1.15)*(.72+.28*sin(time*(1.4+fract(i*.37))+i*17.));
 vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p;
 gl_PointSize=(.15+.13*big)*scale*projectionMatrix[1][1]/-p.z; }`,
        fragmentShader: `
varying float vOn;
void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*9.)*.2*(1.-d)+exp(-d*d*90.);
 gl_FragColor=vec4(mix(vec3(1.,.46,.1),vec3(1.,.9,.66),min(1.,a*a*2.))*max(a,0.)*vOn,1.);
 #include <colorspace_fragment>
}`,
      }),
    ),
  );
  return {
    lamps,
    update(time, cheer, height) {
      uniforms.time.value = time;
      uniforms.cheer.value = cheer;
      uniforms.scale.value = height / 2;
    },
  };
}
