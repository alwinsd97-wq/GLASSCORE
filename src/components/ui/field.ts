// Each record describes one point in the same coordinate system in both renderers.
// x/y/z are in globe radii, followed by diameter in CSS pixels and opacity.
export function createField() {
  let seed = 1841;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const points: number[] = [];
  const tau = Math.PI * 2;
  const put = (x: number, y: number, z: number, size: number, strength: number) => {
    points.push(x, y, z, size, strength);
  };

  // Tilted, gently rippled latitude lines. Occlusion on the back hemisphere
  // and glints on the silhouette give the cloud a hollow, luminous edge.
  for (let i = 0; i < 175; i++) {
    const v = (i / 174 - .5) * Math.PI;
    const n = Math.floor(248 * Math.cos(v)) + 5;
    const band = .55 + .45 * Math.cos(18 * v + 2 * Math.sin(5 * v));
    for (let j = 0; j < n; j++) {
      const u = tau * (j + .15 * random()) / n;
      const w = v + .12 * Math.cos(v) * Math.sin(3 * u + 4 * v) + .054 * Math.sin(7 * v - 2 * u);
      const r = 1 + .038 * Math.cos(5 * u - 5 * v) * Math.cos(v) + .027 * Math.sin(9 * w + 3 * u) + random() ** 6 * .08;
      const x = r * Math.cos(w) * Math.sin(u), y = r * Math.sin(w), z = r * Math.cos(w) * Math.cos(u);
      const edge = (1 - Math.min(1, Math.abs(z))) ** 3;
      const shine = (.18 + .67 * band + edge * .66) * (.46 + .54 * Math.sin(3 * u + w * 5) ** 2);
      const bright = (.13 + .88 * random() ** 2) * shine * (z < 0 ? .28 : 1);
      put(.93*x - .37*y, .37*x + .93*y, z, .75 + random() ** 2 * 1.7 + edge * .55, bright);
    }
  }

  // Long, loose strands pass in front of and behind the globe.
  for (let i = 0; i < 68; i++) {
    const lane = (i % 34) / 33 - .5;
    const back = i >= 34;
    for (let j = 0; j < 244; j++) {
      const x = (j + random() * .6) / 244 * 5.8 - 3.3;
      const y = .23 * x + .25 * Math.sin(x * 2.5 + lane * 2.4) +
        lane * (.36 + .24 * Math.cos(x * 4 + lane)) + (back ? .55 : -.16) + (random() - .5) * .036;
      const power = (.15 + random() ** 3 * .68) * (back && x*x + y*y < 1 ? .12 : .88);
      put(x, y, back ? -1.2 : 1.2, .74 + random() * 1.35, power);
    }
  }
  for (let i = 0; i < 3500; i++) {
    const a = random() * tau, r = .9 + random() ** 2 * 2.5;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    put(x, y, 0, .72 + random() ** 6 * 3.1, .08 + .78 * random() ** 3);
  }
  return new Float32Array(points);
}

export function geometry(width: number, height: number) {
  const stacked = width < 610 && height > 360;
  const radius = stacked ? Math.min(width * .267, (height - 218) * .38) : Math.min(height * .393, width * .183);
  return { radius, x: stacked ? width * .5 : width * .735, y: stacked ? height - radius * 1.3 : height * .5 };
}
