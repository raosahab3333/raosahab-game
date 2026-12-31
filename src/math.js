(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});

  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;
  const GRAVITY = 9.80665;

  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function moveTowards(current, target, maxDelta) {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + Math.sign(target - current) * maxDelta;
  }

  /**
   * Piecewise linear table interpolation.
   * Table entries are [x, y] sorted by ascending x.
   */
  function sampleCurve(table, x) {
    const n = table.length;
    if (n === 0) return 0;
    if (x <= table[0][0]) return table[0][1];
    if (x >= table[n - 1][0]) return table[n - 1][1];
    for (let i = 0; i < n - 1; i++) {
      const x0 = table[i][0];
      const x1 = table[i + 1][0];
      if (x >= x0 && x <= x1) {
        const t = (x - x0) / (x1 - x0 || 1e-9);
        return table[i][1] + (table[i + 1][1] - table[i][1]) * t;
      }
    }
    return table[n - 1][1];
  }

  function vec3(x = 0, y = 0, z = 0) {
    return { x, y, z };
  }

  function vec3Add(a, b) {
    return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
  }

  function vec3Sub(a, b) {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  }

  function vec3Scale(v, s) {
    return { x: v.x * s, y: v.y * s, z: v.z * s };
  }

  function vec3Dot(a, b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
  }

  function vec3Cross(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x,
    };
  }

  function vec3Len(v) {
    return Math.hypot(v.x, v.y, v.z);
  }

  function vec3Normalize(v) {
    const len = Math.hypot(v.x, v.y, v.z);
    if (len < 1e-12) return { x: 0, y: 0, z: 1 };
    const inv = 1 / len;
    return { x: v.x * inv, y: v.y * inv, z: v.z * inv };
  }

  function quatIdentity() {
    return { w: 1, x: 0, y: 0, z: 0 };
  }

  function quatFromAxisAngle(ax, ay, az, angleRad) {
    const half = angleRad * 0.5;
    const s = Math.sin(half);
    const len = Math.hypot(ax, ay, az) || 1;
    const inv = s / len;
    return {
      w: Math.cos(half),
      x: ax * inv,
      y: ay * inv,
      z: az * inv,
    };
  }

  function quatFromEulerZYX(yaw, pitch, roll) {
    const cy = Math.cos(yaw * 0.5);
    const sy = Math.sin(yaw * 0.5);
    const cp = Math.cos(pitch * 0.5);
    const sp = Math.sin(pitch * 0.5);
    const cr = Math.cos(roll * 0.5);
    const sr = Math.sin(roll * 0.5);
    return {
      w: cr * cp * cy + sr * sp * sy,
      x: sr * cp * cy - cr * sp * sy,
      y: cr * sp * cy + sr * cp * sy,
      z: cr * cp * sy - sr * sp * cy,
    };
  }

  function quatNormalize(q) {
    const len = Math.hypot(q.w, q.x, q.y, q.z);
    if (len < 1e-12) return { w: 1, x: 0, y: 0, z: 0 };
    const inv = 1 / len;
    return { w: q.w * inv, x: q.x * inv, y: q.y * inv, z: q.z * inv };
  }

  function quatMul(a, b) {
    return {
      w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
      x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
      y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
      z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    };
  }

  /**
   * Integrate body-frame angular velocity omegaBody over dt using exact exponential map.
   * q_new = q * exp(0.5 * omegaBody * dt)
   */
  function quatIntegrateBodyOmega(q, omegaBody, dt) {
    const mag = Math.hypot(omegaBody.x, omegaBody.y, omegaBody.z);
    const angle = mag * dt;
    if (angle < 1e-9) {
      const halfDt = 0.5 * dt;
      const dq = {
        w: 1,
        x: omegaBody.x * halfDt,
        y: omegaBody.y * halfDt,
        z: omegaBody.z * halfDt,
      };
      return quatNormalize(quatMul(q, dq));
    }
    const half = angle * 0.5;
    const s = Math.sin(half) / mag;
    const dq = {
      w: Math.cos(half),
      x: omegaBody.x * s,
      y: omegaBody.y * s,
      z: omegaBody.z * s,
    };
    return quatNormalize(quatMul(q, dq));
  }

  /**
   * Rotate vector v from body frame to world frame using unit quaternion q.
   */
  function quatRotateVec(q, v, out) {
    const ux = q.x, uy = q.y, uz = q.z, s = q.w;
    const tx = 2 * (uy * v.z - uz * v.y);
    const ty = 2 * (uz * v.x - ux * v.z);
    const tz = 2 * (ux * v.y - uy * v.x);
    const rx = v.x + s * tx + (uy * tz - uz * ty);
    const ry = v.y + s * ty + (uz * tx - ux * tz);
    const rz = v.z + s * tz + (ux * ty - uy * tx);
    if (out) { out.x = rx; out.y = ry; out.z = rz; return out; }
    return { x: rx, y: ry, z: rz };
  }

  /**
   * Rotate vector v from world frame to body frame using conjugate of unit quaternion q.
   */
  function quatUnrotateVec(q, v) {
    const ux = -q.x, uy = -q.y, uz = -q.z, s = q.w;
    const tx = 2 * (uy * v.z - uz * v.y);
    const ty = 2 * (uz * v.x - ux * v.z);
    const tz = 2 * (ux * v.y - uy * v.x);
    return {
      x: v.x + s * tx + (uy * tz - uz * ty),
      y: v.y + s * ty + (uz * tx - ux * tz),
      z: v.z + s * tz + (ux * ty - uy * tx),
    };
  }

  /**
   * Convert ISO 8855 position/vector (+X fwd, +Y left, +Z up)
   * to Three.js (+X right, +Y up, -Z fwd -> +Z back).
   * Pure proper rotation: det = +1.
   */
  function isoVecToThree(v) {
    return { x: -v.y, y: v.z, z: -v.x };
  }

  function threeVecToIso(v) {
    return { x: -v.z, y: -v.x, z: v.y };
  }

  /**
   * Convert ISO body quaternion to Three.js quaternion under basis change:
   * (x_t, y_t, z_t) = (-y_i, z_i, -x_i).
   */
  function isoQuatToThree(q) {
    return { w: q.w, x: -q.y, y: q.z, z: -q.x };
  }

  /**
   * Extract yaw (rad, +left), pitch (rad, +nose down in ISO +Y right-hand), roll (rad, +right side down).
   */
  function quatToEulerISO(q) {
    const sinr = 2 * (q.w * q.x + q.y * q.z);
    const cosr = 1 - 2 * (q.x * q.x + q.y * q.y);
    const roll = Math.atan2(sinr, cosr);

    const sinp = clamp(2 * (q.w * q.y - q.z * q.x), -1, 1);
    const pitch = Math.asin(sinp);

    const siny = 2 * (q.w * q.z + q.x * q.y);
    const cosy = 1 - 2 * (q.y * q.y + q.z * q.z);
    const yaw = Math.atan2(siny, cosy);
    return { yaw, pitch, roll };
  }

  function quatSlerp(a, b, t) {
    let dot = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z;
    let bx = b.x, by = b.y, bz = b.z, bw = b.w;
    if (dot < 0) {
      dot = -dot;
      bx = -bx; by = -by; bz = -bz; bw = -bw;
    }
    if (dot > 0.9995) {
      return quatNormalize({
        w: lerp(a.w, bw, t),
        x: lerp(a.x, bx, t),
        y: lerp(a.y, by, t),
        z: lerp(a.z, bz, t),
      });
    }
    const theta0 = Math.acos(clamp(dot, -1, 1));
    const theta = theta0 * t;
    const sinTheta = Math.sin(theta);
    const sinTheta0 = Math.sin(theta0);
    const s0 = Math.cos(theta) - dot * (sinTheta / sinTheta0);
    const s1 = sinTheta / sinTheta0;
    return {
      w: s0 * a.w + s1 * bw,
      x: s0 * a.x + s1 * bx,
      y: s0 * a.y + s1 * by,
      z: s0 * a.z + s1 * bz,
    };
  }

  function vec3Lerp(a, b, t) {
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
    };
  }

  ApexSim.Math = {
    DEG2RAD,
    RAD2DEG,
    GRAVITY,
    clamp,
    lerp,
    smoothstep,
    moveTowards,
    sampleCurve,
    vec3,
    vec3Add,
    vec3Sub,
    vec3Scale,
    vec3Dot,
    vec3Cross,
    vec3Len,
    vec3Normalize,
    vec3Lerp,
    quatIdentity,
    quatFromAxisAngle,
    quatFromEulerZYX,
    quatNormalize,
    quatMul,
    quatIntegrateBodyOmega,
    quatRotateVec,
    quatUnrotateVec,
    quatSlerp,
    isoVecToThree,
    threeVecToIso,
    isoQuatToThree,
    quatToEulerISO,
  };
})(window);
