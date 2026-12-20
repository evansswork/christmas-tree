import * as T from "three";
export function actors({ outside, add, group, box, ball, mesh, warm }) {
  const fur = 0x66301b,
    ink = 0x21151b,
    coat = 0xac0920,
    cream = 0xffeacd,
    skin = 0xf6b28b;
  const cylinder = new T.CylinderGeometry(1, 1, 1, 16);
  function link(p, c, a, b, w) {
    const v = new T.Vector3(...a),
      u = new T.Vector3(...b),
      m = v.clone().lerp(u, 0.5);
    const part = mesh(p, cylinder, c, ...m.toArray(), w, v.distanceTo(u), w);
    part.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      u.sub(v).normalize(),
    );
    return part;
  }
  const girl = group(outside),
    head = group(girl, 0, 1.43, 0),
    boots = [],
    arms = [];
  ball(head, 0x321912, 0, -0.09, -0.1, 0.251, 0.37, 0.19);
  ball(head, skin, 0, 0, 0, 0.21, 0.232, 0.193);
  for (const sign of [-1, 1]) {
    ball(head, ink, sign * 0.083, 0, 0.179, 0.022, 0.032, 0.013);
    ball(head, cream, sign * 0.083 + 0.004, 0.011, 0.19, 0.007);
    ball(head, 0xeb866c, sign * 0.12, -0.047, 0.15, 0.037, 0.013, 0.012);
    ball(
      head,
      0x422017,
      sign * 0.19,
      -0.103,
      0.044,
      0.056,
      0.292,
      0.109,
    ).rotation.z = sign * 0.1;
    ball(
      head,
      0x492018,
      sign * 0.098,
      0.147,
      0.12,
      0.132,
      0.071,
      0.069,
    ).rotation.z = -sign * 0.52;
    const arm = group(girl, sign * 0.193, 1.05, 0);
    arms.push(arm);
    ball(arm, coat, 0, -0.173, 0, 0.083, 0.24, 0.086);
    ball(arm, cream, 0, -0.34, 0, 0.087, 0.05, 0.088);
    ball(arm, ink, 0, -0.412, 0, 0.067, 0.083, 0.067);
    const leg = group(girl, sign * 0.1, 0.65, 0);
    boots.push(leg);
    link(leg, ink, [0, 0, 0], [0, -0.55, 0], 0.076);
    link(leg, 0x502317, [0, -0.31, 0], [0, -0.59, 0], 0.09);
    ball(leg, cream, 0, -0.32, 0, 0.098, 0.045, 0.098);
    ball(leg, 0x432019, 0, -0.575, 0.04, 0.094, 0.08, 0.14);
  }
  for (let j = -3; j <= 3; j++)
    ball(head, 0x892529, j * 0.011, -0.088 + j * j * 0.001, 0.18, 0.007);
  ball(head, coat, 0, 0.201, -0.022, 0.26, 0.2, 0.241);
  ball(head, cream, 0, 0.143, 0, 0.274, 0.068, 0.25);
  ball(head, cream, 0, 0.403, -0.029, 0.084);
  mesh(
    girl,
    new T.CylinderGeometry(0.175, 0.282, 0.61, 32),
    coat,
    0,
    0.828,
    0,
    1,
    1,
    0.78,
  );
  ball(girl, cream, 0, 0.52, 0, 0.292, 0.052, 0.235);
  ball(girl, cream, 0, 1.147, 0, 0.243, 0.091, 0.211);
  for (let i = 0; i < 4; i++)
    ball(girl, warm, 0, 0.65 + i * 0.113, 0.21 - i * 0.014, 0.019);
  // Pivot the coat, head and arms at the hips without tipping the boots.
  const torso = group(girl, 0, 0.65, 0);
  for (const part of [...girl.children]) {
    if (part !== torso && !boots.includes(part)) torso.attach(part);
  }
  const sleigh = group(outside),
    horse = group(sleigh, 1.11, 0, 0),
    feet = [];
  ball(horse, fur, 0, 1.12, 0, 0.913, 0.378, 0.32);
  for (const side of [-1, 1]) {
    ball(horse, fur, 0.521 * side, 1.13, 0, 0.398, 0.406, 0.36);
    for (const sign of [-1, 1]) {
      const leg = group(horse, 0.605 * side, 1.06, 0.194 * sign);
      const shin = group(leg, -0.071 * side, -0.51, 0);
      feet.push({ leg, shin, phase: sign * side });
      ball(leg, fur, -0.03 * side, -0.144, 0, 0.152, 0.335, 0.13);
      link(leg, fur, [0, 0, 0], [-0.071 * side, -0.51, 0], 0.092);
      ball(shin, fur, 0, 0, 0, 0.104);
      link(shin, 0x402018, [0, 0, 0], [0.08 * side, -0.45, 0], 0.067);
      ball(shin, ink, 0.08 * side + 0.02, -0.46, 0, 0.11, 0.09, 0.088);
    }
    ball(
      horse,
      fur,
      1.061,
      2.08,
      0.099 * side,
      0.059,
      0.144,
      0.054,
    ).rotation.z = -0.25;
    ball(horse, ink, 1.24, 1.864, 0.159 * side, 0.034);
    ball(horse, cream, 1.25, 1.876, 0.186 * side, 0.009);
    link(
      horse,
      coat,
      [1.09, 1.988, 0.17 * side],
      [1.37, 1.545, 0.139 * side],
      0.027,
    );
    link(
      sleigh,
      0xc78e45,
      [-1.82, 1.09, side * 0.22],
      [2.48, 1.54, side * 0.15],
      0.012,
    );
    link(
      sleigh,
      0xb3813c,
      [-1.65, 0.61, side * 0.49],
      [1.44, 1.08, side * 0.38],
      0.041,
    );
    for (let k = 0; k < 2; k++)
      link(
        sleigh,
        0xcb992e,
        [-2.32 + k * 1.34, 0.08, side * 0.47],
        [-2.32 + k * 1.34, 0.46, side * 0.47],
        0.043,
      );
    link(
      sleigh,
      0xcaa061,
      [-2.93, 0.066, side * 0.47],
      [-0.61, 0.066, side * 0.47],
      0.054,
    );
    link(
      sleigh,
      0xcaa061,
      [-0.61, 0.066, side * 0.47],
      [-0.37, 0.31, side * 0.47],
      0.054,
    );
    box(sleigh, coat, -1.73, 0.56, 0.53 * side, 1.89, 0.35, 0.087);
    box(sleigh, 0xf8ae3b, -1.73, 0.74, 0.53 * side, 1.92, 0.048, 0.092);
    for (let i = 0; i < 10; i++)
      ball(sleigh, warm, -2.55 + i * 0.183, 0.56, 0.58 * side, 0.029);
  }
  ball(horse, fur, 0.831, 1.51, 0, 0.294, 0.582, 0.248).rotation.z = -0.462;
  ball(horse, fur, 1.224, 1.774, 0, 0.342, 0.189, 0.177).rotation.z = -0.78;
  ball(horse, 0x362021, 1.428, 1.565, 0, 0.147, 0.119, 0.143);
  ball(horse, ink, -1.018, 0.981, 0, 0.128, 0.566, 0.119).rotation.z = -0.31;
  for (let i = 0; i < 12; i++)
    ball(
      horse,
      ink,
      0.484 + i * 0.045,
      1.451 + i * 0.051,
      0,
      0.101,
      0.139,
      0.115,
    );
  ball(horse, coat, 0.79, 1.45, 0, 0.321, 0.075, 0.28).rotation.z = -0.38;
  box(sleigh, coat, -1.73, 0.397, 0, 1.94, 0.137, 1.11);
  box(sleigh, coat, -2.61, 0.757, 0, 0.183, 0.81, 1.14);
  box(sleigh, cream, -2.27, 0.665, 0, 0.61, 0.22, 1.04);
  box(sleigh, coat, -0.82, 0.67, 0, 0.16, 0.52, 1.12);
  function pose(
    time,
    walking,
    seated,
    reach = 0,
    stride = walking,
    bend = 0,
    lift = 0,
  ) {
    torso.rotation.x = bend * 0.99;
    head.rotation.x = bend * 0.26;
    torso.position.z = -0.105 * bend;
    torso.position.y = 0.65 - 0.055 * bend;
    feet.forEach(({ leg, shin, phase }) => {
      leg.rotation.z = Math.sin(time * 10) * walking * phase * 0.42;
      shin.rotation.z =
        -Math.max(0, phase * Math.cos(time * 10)) * walking * 0.65;
    });
    head.rotation.y = 0.125 * Math.sin(time * 2);
    boots.forEach((b, i) => {
      const wave = (i ? 1 : -1) * Math.sin(time * 9) * stride;
      b.rotation.x = seated ? -1.18 : wave * 0.52;
      arms[i].rotation.x = seated
        ? -1.2
        : wave * -0.48 - (i ? reach : 0) - bend * (1.25 + lift * 1.08);
    });
  }
  return { girl, sleigh, pose };
}
