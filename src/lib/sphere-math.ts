export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// Row-major 3x3 orthonormal rotation matrix for gimbal-lock-free trackball spin.
export type Mat3 = [
  number, number, number,
  number, number, number,
  number, number, number,
];

export function identityMat3(): Mat3 {
  return [1, 0, 0, 0, 1, 0, 0, 0, 1];
}

export function buildFibonacciSphere(count: number): Vec3[] {
  const points: Vec3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    points.push({
      x: Math.cos(theta) * radius,
      y,
      z: Math.sin(theta) * radius,
    });
  }
  return points;
}

export function buildConstellationEdges(
  points: Vec3[],
  neighbors = 3,
): Array<[number, number]> {
  const seen = new Set<string>();
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < points.length; i += 1) {
    const dists: Array<{ j: number; d: number }> = [];
    for (let j = 0; j < points.length; j += 1) {
      if (i === j) continue;
      const dx = points[i].x - points[j].x;
      const dy = points[i].y - points[j].y;
      const dz = points[i].z - points[j].z;
      dists.push({ j, d: dx * dx + dy * dy + dz * dz });
    }
    dists.sort((a, b) => a.d - b.d);
    for (let k = 0; k < Math.min(neighbors, dists.length); k += 1) {
      const a = Math.min(i, dists[k].j);
      const b = Math.max(i, dists[k].j);
      const key = `${a}:${b}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([a, b]);
      }
    }
  }
  return edges;
}

export function rotationFromAxisAngle(axis: Vec3, angle: number): Mat3 {
  const len = Math.hypot(axis.x, axis.y, axis.z);
  if (len < 1e-8 || Math.abs(angle) < 1e-8) return identityMat3();
  const x = axis.x / len;
  const y = axis.y / len;
  const z = axis.z / len;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c,
  ];
}

export function mulMat3(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

export function transformVec3(m: Mat3, v: Vec3): Vec3 {
  return {
    x: m[0] * v.x + m[1] * v.y + m[2] * v.z,
    y: m[3] * v.x + m[4] * v.y + m[5] * v.z,
    z: m[6] * v.x + m[7] * v.y + m[8] * v.z,
  };
}

export function orthonormalizeMat3(m: Mat3): Mat3 {
  const r0Len = Math.hypot(m[0], m[1], m[2]) || 1;
  const r0: Vec3 = { x: m[0] / r0Len, y: m[1] / r0Len, z: m[2] / r0Len };
  const dot01 = r0.x * m[3] + r0.y * m[4] + r0.z * m[5];
  const r1Raw: Vec3 = {
    x: m[3] - dot01 * r0.x,
    y: m[4] - dot01 * r0.y,
    z: m[5] - dot01 * r0.z,
  };
  const r1Len = Math.hypot(r1Raw.x, r1Raw.y, r1Raw.z) || 1;
  const r1: Vec3 = { x: r1Raw.x / r1Len, y: r1Raw.y / r1Len, z: r1Raw.z / r1Len };
  const r2: Vec3 = {
    x: r0.y * r1.z - r0.z * r1.y,
    y: r0.z * r1.x - r0.x * r1.z,
    z: r0.x * r1.y - r0.y * r1.x,
  };
  return [r0.x, r0.y, r0.z, r1.x, r1.y, r1.z, r2.x, r2.y, r2.z];
}

export function stepRotateTowardFront(
  current: Mat3,
  localTarget: Vec3,
  factor: number,
): { matrix: Mat3; remaining: number } {
  const world = transformVec3(current, localTarget);
  const dot = Math.max(-1, Math.min(1, world.z));
  const angle = Math.acos(dot);
  if (angle < 0.008) return { matrix: current, remaining: 0 };
  // Cross product of world and (0, 0, 1) is (world.y, -world.x, 0).
  const axis: Vec3 =
    Math.hypot(world.y, -world.x) < 1e-5
      ? { x: 0, y: 1, z: 0 }
      : { x: world.y, y: -world.x, z: 0 };
  const step = rotationFromAxisAngle(axis, angle * factor);
  return {
    matrix: orthonormalizeMat3(mulMat3(step, current)),
    remaining: angle,
  };
}
