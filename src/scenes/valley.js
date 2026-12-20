import * as T from "three";
import { fbm, noise, seeded, snowNormals } from "../models/nature.js";
const { sin, cos, abs, PI } = Math,
  { smoothstep, clamp, damp } = T.MathUtils;
export const LENGTH = 400;
const SPEED = 14;
// The valley bends gently; everything is laid out around this centre line.
export const centre = (z) => 15 * sin(z * 0.013);
export function height(x, z) {
  const d = abs(x - centre(z));
  const ridge = 1 - abs(2 * fbm(x * 0.017 + 9, z * 0.017, 5) - 1);
  return (
    fbm(x * 0.07, z * 0.07, 4) * 3 +
    smoothstep(d, 17, 95) * (14 + 78 * ridge ** 2.2)
  );
}
export function createValley({ glow, group, box, mesh, batch, card }) {
  const scene = new T.Scene(),
    r = seeded(24);
  scene.fog = new T.FogExp2(0x152a52, 0.0088);
  scene.add(new T.HemisphereLight(0x7396e0, 0x1c2c55, 0.95));
  const moonAt = new T.Vector3(-0.17, 0.2, -1).normalize();
  const moon = new T.DirectionalLight(0xc9dcff, 2.5);
  moon.position.set(-0.5, 0.5, -0.7);
  scene.add(moon);
  const fill = new T.DirectionalLight(0xffd9b0, 0.85);
  fill.position.set(0.3, 0.6, 1);
  scene.add(fill);
  const sky = new T.Mesh(
    new T.SphereGeometry(420, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { moon: { value: moonAt }, time: { value: 0 } },
      vertexShader: `varying vec3 dir;
void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;uniform vec3 moon;uniform float time;
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);}
void main(){
 vec3 d=normalize(dir);float h=max(d.y,0.);
 vec3 c=mix(vec3(.018,.05,.16),vec3(.002,.007,.036),smoothstep(0.,.42,h));
 vec3 q=d*170.,cell=floor(q);float s=hash(cell);
 vec3 o=vec3(hash(cell+7.),hash(cell+13.),hash(cell+29.))*.6+.2;
 float star=smoothstep(.2,.0,length(fract(q)-o))*step(.972,s);
 c+=star*(.35+.65*fract(s*911.))*(.8+.2*sin(time*2.+s*900.))*smoothstep(.01,.12,h);
 float m=dot(d,moon);
 c+=vec3(.95,.93,.84)*smoothstep(.99935,.9995,m)*(.72+.28*noise(d*55.));
 c+=vec3(.16,.23,.42)*pow(max(m,0.),190.)+vec3(.03,.05,.12)*pow(max(m,0.),14.);
 vec3 w=vec3(d.x*3.,d.y*13.,d.z*3.)+vec3(time*.012,0,0);
 float cloud=noise(w)*.55+noise(w*2.3)*.28+noise(w*5.)*.17;
 cloud=smoothstep(.5,.82,cloud)*smoothstep(.03,.12,h)*(1.-smoothstep(.35,.7,h));
 c=mix(c,vec3(.018,.034,.085)+vec3(.2,.25,.36)*pow(max(m,0.),16.),cloud*.75);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`,
    }),
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);

  const land = new T.PlaneGeometry(250, 620, 140, 330);
  land.rotateX(-PI / 2);
  const p = land.attributes.position,
    tint = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) - 270,
      x = p.getX(i) + centre(z);
    p.setXYZ(i, x, height(x, z), z);
  }
  land.computeVertexNormals();
  const snow = new T.Color(0xdfe9fb),
    rock = new T.Color(0x2c3346),
    c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const steep = 1 - land.attributes.normal.getY(i);
    c.lerpColors(
      snow,
      rock,
      smoothstep(steep + noise(p.getX(i) * 0.3, p.getZ(i) * 0.3) * 0.2, 0.42, 0.6),
    ).toArray(tint, i * 3);
  }
  land.setAttribute("color", new T.BufferAttribute(tint, 3));
  const normals = snowNormals(6);
  normals.repeat.set(34, 84);
  scene.add(
    new T.Mesh(
      land,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.82,
        normalMap: normals,
        normalScale: new T.Vector2(0.75, 0.75),
      }),
    ),
  );

  // Forest of crossed cards, densest where the slopes begin.
  const cross = new T.PlaneGeometry(0.6, 1.02, 1, 1);
  cross.translate(0, 0.5, 0);
  const forest = new T.InstancedMesh(
    cross,
    new T.MeshBasicMaterial({ map: card, alphaTest: 0.42, side: T.DoubleSide }),
    5200,
  );
  const o = new T.Object3D();
  for (let i = 0; i < forest.count; ) {
    const z = 40 - r() * 560,
      d = 8 + 62 * r() ** 1.4,
      x = centre(z) + (r() < 0.5 ? -d : d);
    if (fbm(x * 0.035, z * 0.035, 3) < 0.36 + r() * 0.12) continue;
    const s = (4 + r() * 7) * smoothstep(d, -6, 18);
    const turn = r() * PI;
    c.setScalar(0.5 + r() * 0.45);
    for (let k = 0; k < 2 && i < forest.count; k++, i++) {
      o.position.set(x, height(x, z) - 0.3, z);
      o.rotation.y = turn + (k * PI) / 2;
      o.scale.set(s * 1.1, s, s);
      o.updateMatrix();
      forest.setMatrixAt(i, o.matrix);
      forest.setColorAt(i, c);
    }
  }
  forest.frustumCulled = false;
  scene.add(forest);

  // Hamlets whose windows are still lit.
  const village = group(scene),
    pane = new T.MeshBasicMaterial({ color: 0xffbd62 }),
    roof = new T.ExtrudeGeometry(
      new T.Shape([[-1.75, 0], [0, 1.45], [1.75, 0], [1.6, -0.12], [0, 1.15], [-1.6, -0.12]].map((q) => new T.Vector2(...q))),
      { depth: 3.6, bevelEnabled: false },
    ).translate(0, 0, -1.8),
    gable = new T.ExtrudeGeometry(
      new T.Shape([[-1.15, 0], [0, 1.1], [1.15, 0]].map((q) => new T.Vector2(...q))),
      { depth: 3, bevelEnabled: false },
    ).translate(0, 0, -1.5);
  for (let i = 0; i < 26; i++) {
    const z = -25 - Math.floor(i / 5) * 78 - r() * 34,
      x = centre(z) + (i % 2 ? 1 : -1) * (9.5 + r() * 8);
    const home = group(village, x, height(x, z) - 0.2, z),
      s = 1 + r() * 0.5;
    home.scale.setScalar(s);
    home.rotation.y = r() * 6;
    box(home, 0x3d2619, 0, 1, 0, 3, 2, 2.3);
    mesh(home, roof, 0xe5eeff, 0, 1.93, 0, 1, 1, 1).rotation.y = PI / 2;
    mesh(home, gable, 0x3d2619, 0, 1.95, 0, 1, 1, 1).rotation.y = PI / 2;
    box(home, 0x33241f, 0.8, 3.1, 0.2, 0.35, 1.2, 0.35);
    for (const side of [-1, 1])
      for (const u of [-0.8, 0.1, 0.9])
        box(home, pane, u, 1.05, side * 1.16, 0.42, 0.55, 0.03);
    const light = glow(scene, x, height(x, z) + 1.1, z, 6.5 * s, 0xff9a3a);
    light.material.opacity = 0.5;
    light.material.fog = true;
  }
  batch(village);

  // Low mist that slides past and gives the flight a sense of speed.
  const mist = [];
  for (let i = 0; i < 26; i++) {
    const z = -30 - i * 17,
      m = glow(scene, centre(z) + (r() - 0.5) * 52, 3 + r() * 5, z, 1, 0x5d7fc0);
    m.scale.set(34 + r() * 26, 7 + r() * 5, 1);
    m.material.opacity = 0.11;
    mist.push(m);
  }
  const N = 1100,
    flakes = new Float32Array(N * 6),
    seed = Array.from({ length: N }, () => [r() * 44, r() * 26, r() * 60]);
  const streaks = new T.BufferGeometry();
  streaks.setAttribute("position", new T.BufferAttribute(flakes, 3));
  const snowfall = new T.LineSegments(
    streaks,
    new T.LineBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.5, fog: false }),
  );
  snowfall.frustumCulled = false;
  scene.add(snowfall);

  const hero = { x: 0, y: 9, z: 0, vx: 0, vy: 0 };
  return {
    scene,
    hero,
    reset() {
      Object.assign(hero, { x: 0, y: 9, z: 0, vx: 0, vy: 0 });
    },
    // `aim` is a held pointer in -1..1; otherwise `axis` comes from the keys.
    fly(dt, axis, aim) {
      const want = aim
        ? [
            clamp((aim.x * 9 - hero.x) * 2.2, -11, 11),
            clamp((9 + aim.y * 6 - hero.y) * 2.2, -8, 8),
          ]
        : [axis.x * 10, axis.y * 7];
      hero.vx = damp(hero.vx, want[0], 3.6, dt);
      hero.vy = damp(hero.vy, want[1], 3.6, dt);
      hero.x = clamp(hero.x + hero.vx * dt, -9, 9);
      hero.y = clamp(hero.y + hero.vy * dt, 4.6, 15);
      hero.z -= SPEED * dt;
      return hero.z < -LENGTH;
    },
    render(renderer, camera, sleigh, time) {
      const { x, y, z, vx, vy } = hero,
        heading = Math.atan(15 * 0.013 * cos(z * 0.013));
      sleigh.position.set(centre(z) + x, y + 0.14 * sin(time * 2.1), z);
      sleigh.rotation.set(vx * 0.035, PI / 2 + heading - vx * 0.022, vy * 0.035, "YZX");
      const wide = Math.max(0, 1 - camera.aspect);
      camera.fov = 52 + 14 * wide;
      camera.updateProjectionMatrix();
      const back = 8.2 + 3 * wide;
      camera.position.set(
        centre(z + back) + x * (0.8 + 0.2 * wide) + 1.5 - 1.9 * wide,
        Math.max(y * 0.86 + 4, 5.8),
        z + back,
      );
      camera.lookAt(T.MathUtils.lerp(centre(z - 16), centre(z), wide) + x * (0.62 + 0.38 * wide), y * 0.8 + 1.4, z - 16);
      camera.rotateZ(-vx * 0.006);
      sky.position.copy(camera.position);
      sky.material.uniforms.time.value = time;
      for (let i = 0; i < N; i++) {
        const [a, b, d] = seed[i],
          wrap = (v, n) => ((v % n) + n) % n;
        const fx = camera.position.x - 22 + wrap(a - camera.position.x + sin(time + i) * 0.4, 44),
          fy = camera.position.y - 13 + wrap(b - time * 1.7 - camera.position.y, 26),
          fz = camera.position.z - 60 + wrap(d - camera.position.z, 60);
        flakes.set([fx, fy, fz, fx, fy + 0.035, fz - 0.2], i * 6);
      }
      streaks.attributes.position.needsUpdate = true;
      renderer.render(scene, camera);
    },
  };
}
