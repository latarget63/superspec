import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { road, slope } from "./physics";
const L = 64;
function paving(aniso: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d")!,
    im = ctx.createImageData(512, 512);
  let seed = 5;
  for (let i = 0; i < im.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = (i / 4) % 512,
      v = 121 + ((seed >>> 24) - 128) * 0.23 + 5 * Math.sin(x * 0.05);
    im.data.set([v, v - 1, v - 3, 255], i);
  }
  ctx.putImageData(im, 0, 0);
  ctx.fillStyle = "#efece0";
  ctx.fillRect(253, 0, 6, 168);
  for (const x of [13, 493]) ctx.fillRect(x, 0, 5, 512);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapT = T.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
}
export function village(scene: T.Scene, aniso: number) {
  const chunks = new Map<number, T.Group>(),
    tex = paving(aniso);
  const asphalt = new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide });
  const plain = new T.MeshLambertMaterial(),
    cube = new T.BoxGeometry();
  const tree = new T.IcosahedronGeometry(1, 1),
    farTree = new T.IcosahedronGeometry(1, 0);
  const leaves = tree.getAttribute("position");
  for (let j = 0; j < leaves.count; j++) {
    const n = new T.Vector3().fromBufferAttribute(leaves, j);
    n.multiplyScalar(1 + 0.092 * Math.cos(17 * n.x + 7 * n.y + 11 * n.z));
    leaves.setXYZ(j, n.x, n.y, n.z);
  }
  const roof = new T.ConeGeometry(0.75, 1, 4).rotateY(Math.PI / 4);
  const grass = paving(aniso);
  grass.repeat.set(97, 97);
  grass.wrapS = T.RepeatWrapping;
  const gc = grass.image.getContext("2d");
  gc.drawImage(grass.image, 45, 230, 174, 274, 0, 0, 512, 512);
  gc.fillStyle = "rgba(155,186,88,.52)";
  gc.fillRect(0, 0, 512, 512);
  grass.needsUpdate = true;
  const field = new T.Mesh(
    new T.PlaneGeometry(800, 800).rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ map: grass, color: 0xffffff }),
  );
  field.position.y = -0.055;
  scene.add(field);
  function make(id: number, near: boolean) {
    let seed = (id * 131071 + 994637) >>> 0;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const g = new T.Group();
    g.position.z = id * L;
    g.userData.near = near;
    const pos: number[] = [],
      uv: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= 32; i++) {
      const z = i * 2,
        x = road(g.position.z + z);
      pos.push(x + 4, 0, z, x - 4, 0, z);
      uv.push(0, z / 8, 1, z / 8);
      const k = i * 2;
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    g.add(new T.Mesh(geo, asphalt));
    const queue = new Map<T.BufferGeometry, [T.Matrix4, T.Color][]>(),
      o = new T.Object3D();
    function place(
      shape: T.BufferGeometry,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: number,
      angle = 0,
    ) {
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.rotation.y = angle;
      o.updateMatrix();
      if (!queue.has(shape)) queue.set(shape, []);
      queue.get(shape)!.push([o.matrix.clone(), new T.Color(c)]);
    }
    const curbs: T.BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      for (let z = 1; z < L; z += 2) {
        const t = g.position.z + z,
          a = Math.atan(slope(t));
        curbs.push(
          cube
            .clone()
            .scale(1.38, 0.14, 2.1 / Math.cos(a))
            .rotateY(a)
            .translate(road(t) + side * 4.68, 0.012, z),
        );
      }
      for (let z = 8; z < L; z += 16) {
        const x = road(g.position.z + z),
          home = rand() > 0.26,
          H = 3.2 + Math.floor(rand() * 2) * 2.65;
        const wall = [0xe9d7b6, 0xc3ac8f, 0xf2e5ce, 0xcfc7b8][
          Math.floor(rand() * 4)
        ];
        const tile = rand() > 0.46 ? 0x93492e : 0x535454;
        const X = x + side * (12 + rand() * 2),
          b = X - side * 3.54;
        if (home) {
          place(cube, X, H / 2, z, 7, H, 9, wall);
          if (near) {
            place(cube, X, 0.28, z, 7.14, 0.6, 9.12, 0x897964);
            place(cube, X, H - 0.09, z, 7.42, 0.19, 9.38, 0x604e40);
            for (const q of [-1, 1])
              for (const j of [-1, 1]) {
                place(
                  cube,
                  X + j * 1.6,
                  H - 2.1,
                  z + q * 4.55,
                  1.24,
                  0.11,
                  0.14,
                  0xeaddc2,
                );
                place(
                  cube,
                  X + j * 1.6,
                  H - 1.42,
                  z + q * 4.61,
                  0.08,
                  1.35,
                  0.07,
                  0xeaddc2,
                );
              }
          }
          place(roof, X, H + 1.12, z, 7.35, 2.35, 9.3, tile);
          if (near) {
            place(cube, X + 0.9, H + 1.95, z + 2, 0.65, 2, 0.75, 0x95604b);
            place(cube, b, 1.08, z, 0.14, 2.16, 1.14, 0x483a31);
            for (let y = 1.65; y < H; y += 2.65)
              for (const dz of [-2.9, 0, 2.9]) {
                if (!dz && y < 2) continue;
                place(cube, b, y, z + dz, 0.14, 1.36, 1.08, 0x31414c);
                place(
                  cube,
                  b - side * 0.09,
                  y,
                  z + dz,
                  0.05,
                  1.4,
                  0.065,
                  0xe9dfca,
                );
                place(
                  cube,
                  b - side * 0.09,
                  y - 0.68,
                  z + dz,
                  0.18,
                  0.105,
                  1.4,
                  0xffefd7,
                );
                for (const q of [-1, 1])
                  place(
                    cube,
                    b,
                    y,
                    z + dz + q * 0.85,
                    0.12,
                    1.43,
                    0.48,
                    0x536e71,
                  );
              }
            for (const q of [-1, 1])
              for (const j of [-1, 1])
                place(
                  cube,
                  X + j * 1.6,
                  H - 1.42,
                  z + q * 4.54,
                  1.04,
                  1.35,
                  0.1,
                  0x43505a,
                );
          }
        }
        for (let n = 0; n < 4; n++) {
          const off = rand(),
            r = 1.6 + rand() * 1.7,
            tz = z + (rand() - 0.5) * 14,
            tx = x + side * (n ? 20 + off * 32 : home ? 9 : 10 + off * 3);
          const Z = n ? tz : z + 6;
          place(cube, tx, 1.55, Z, 0.35, 3.2, 0.36, 0x594734);
          place(
            near ? tree : farTree,
            tx,
            3 + r * 0.5,
            Z,
            r,
            r * 1.43,
            r,
            [0x466435, 0x60843f, 0x78914b, 0x365735][n],
          );
        }
        const a = Math.atan(slope(g.position.z + z));
        place(cube, x + side * 6.4, 0.64, z, 0.95, 1.34, 10, 0x51672e, a);
        if (near && side === -1 && z === 24) {
          const x1 = x - 4.6;
          place(cube, x1, 1, z, 0.065, 2, 0.065, 0x8e8d85);
          place(cube, x1, 1.96, z, 1.36, 0.42, 0.055, 0xfbfbf5);
          place(cube, x1, 1.96, z - 0.031, 1.28, 0.34, 0.018, 0x2257a1);
          place(cube, x1, 1.96, z - 0.043, 0.66, 0.058, 0.018, 0xffffff);
        }
        if (near && side === 1) {
          const l = x + side * 4.38;
          place(cube, l, 2.25, z, 0.085, 4.5, 0.085, 0x323839);
          place(cube, l - 0.33, 4.5, z, 0.74, 0.075, 0.09, 0x323839);
          place(cube, l - 0.68, 4.41, z, 0.4, 0.13, 0.28, 0xffedc1);
        }
      }
    }
    const path = mergeGeometries(curbs);
    curbs.forEach((c) => c.dispose());
    const sidewalk = new T.Mesh(path, curb);
    g.add(sidewalk);
    for (const [shape, list] of queue) {
      const inst = new T.InstancedMesh(shape, plain, list.length);
      list.forEach(([m, c], i) => {
        inst.setMatrixAt(i, m);
        inst.setColorAt(i, c);
      });
      inst.computeBoundingSphere();
      inst.frustumCulled = true;
      g.add(inst);
    }
    chunks.set(id, g);
    scene.add(g);
  }
  const curb = new T.MeshLambertMaterial({ color: 0xbdb6a8 });
  function remove(id: number) {
    const g = chunks.get(id)!;
    scene.remove(g);
    for (const m of g.children)
      if (m instanceof T.InstancedMesh) m.dispose();
      else (m as T.Mesh).geometry.dispose();
    chunks.delete(id);
  }
  let index = Infinity;
  function update(z: number) {
    const i = Math.floor(z / L);
    if (index === i) return;
    index = i;
    field.position.z = i * L;
    grass.offset.y = (-i * L * 97) / 800;
    for (const [key, g] of chunks)
      if (Math.abs(key - i) > 3 || g.userData.near !== Math.abs(key - i) <= 1)
        remove(key);
    for (let key = i - 3; key <= i + 3; key++)
      if (!chunks.has(key)) make(key, Math.abs(key - i) <= 1);
  }
  return {
    update,
    dispose() {
      for (const key of chunks.keys()) remove(key);
      scene.remove(field);
      for (const x of [
        cube,
        tree,
        farTree,
        roof,
        tex,
        grass,
        asphalt,
        plain,
        curb,
        field.geometry,
        field.material,
      ])
        x.dispose();
    },
  };
}
