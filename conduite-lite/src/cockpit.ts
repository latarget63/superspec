import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Car } from "./physics";

export async function cockpit(renderer: T.WebGLRenderer, scene: T.Scene) {
  const decoder = new KTX2Loader()
    .setTranscoderPath("./basis/")
    .setWorkerLimit(1)
    .detectSupport(renderer);
  const [model, atlas] = await Promise.allSettled([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("./rc.glb"),
    decoder.loadAsync("./instruments.ktx2"),
  ]);
  decoder.dispose();
  if (model.status === "rejected" || atlas.status === "rejected") {
    if (model.status === "fulfilled") release(model.value.scene);
    if (atlas.status === "fulfilled") atlas.value.dispose();
    throw Error("Chargement du GLB ou des cadrans KTX2 impossible");
  }
  const body = model.value.scene,
    texture = atlas.value;
  texture.colorSpace = T.SRGBColorSpace;
  texture.repeat.y = -1;
  texture.offset.y = 1;
  const node = (name: string) => body.getObjectByName(name)!;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 176;
  const screen = new T.CanvasTexture(canvas),
    ctx = canvas.getContext("2d")!;
  screen.colorSpace = T.SRGBColorSpace;
  body.traverse((m) => {
    if (!(m instanceof T.Mesh)) return;
    const label = ["labels", "wheelLabel", "display", "panel"].includes(m.name);
    m.material.dispose();
    m.material =
      m.name === "glass"
        ? new T.MeshStandardMaterial({
            color: 0x476483,
            transparent: true,
            opacity: 0.38,
            side: T.DoubleSide,
            roughness: 0.16,
            depthWrite: false,
          })
        : label
          ? new T.MeshBasicMaterial({
              side: T.DoubleSide,
              map: m.name === "display" ? screen : texture,
              alphaTest: 0.32,
            })
          : new T.MeshStandardMaterial({
              vertexColors: true,
              side: T.DoubleSide,
              roughness: m.name === "paint" ? 0.21 : 0.58,
              metalness: m.name === "paint" ? 0.36 : 0.09,
              envMapIntensity: 0.35,
            });
  });
  const wheel = node("pivot0"),
    gauges = Array.from({ length: 5 }, (_, i) => node("pivot" + (i + 1)));
  const zero = gauges.map((n) => n.quaternion.clone()),
    zAxis = new T.Vector3(0, 0, 1);
  const arms = new T.Group();
  body.add(arms);
  const sleeve = new T.MeshStandardMaterial({ color: 0x202838 }),
    skin = new T.MeshStandardMaterial({ color: 0xba805c });
  const ball = new T.SphereGeometry(1, 12, 8),
    tube = new T.CylinderGeometry(0.038, 0.054, 1, 12);
  const hands = [1, -1].map((side) => {
    const hand = new T.Group();
    wheel.add(hand);
    hand.position.set(0.17 * side, 0.038, -0.014);
    const part = (
      x: number,
      y: number,
      z: number,
      a: number,
      b: number,
      c: number,
    ) => {
      const m = new T.Mesh(ball, skin);
      m.position.set(side * x, y, z);
      m.scale.set(a, b, c);
      hand.add(m);
      return m;
    };
    part(0.002, 0, -0.013, 0.036, 0.049, 0.034);
    part(0.004, -0.021, -0.025, 0.031, 0.037, 0.031);
    part(-0.024, 0.018, -0.015, 0.016, 0.034, 0.017).rotation.z = side * 0.49;
    for (let i = 0; i < 4; i++)
      part(0.015, 0.031 - i * 0.018, 0.015, 0.022, 0.01, 0.023);
    const arm = new T.Mesh(tube, sleeve);
    arms.add(arm);
    return {
      arm,
      hand,
      start: new T.Vector3(0.355 + side * 0.242, 0.602, -0.092),
    };
  });
  const end = new T.Vector3(),
    axis = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const mirrors = [true, false].map((left) => {
    const target = new T.WebGLRenderTarget(512, 256, { depthBuffer: true });
    const cam = new T.PerspectiveCamera(left ? 36 : 27, 2, 0.15, 94);
    cam.position.set(left ? 0.843 : 0, left ? 0.99 : 1.26, left ? 0.41 : 0.16);
    cam.lookAt(left ? 1.09 : 0, 1, -1.7);
    const glass = new T.CircleGeometry(1, 48);
    const points = glass.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i),
        y = points.getY(i);
      const curve = (a: number, p: number) =>
        Math.sign(a) * Math.pow(Math.abs(a), p);
      points.setXYZ(
        i,
        (left ? 0.089 : 0.094) * curve(x, left ? 0.83 : 0.34),
        (left ? 0.054 : 0.024) * curve(y, left ? 0.91 : 0.34) +
          (left ? 0.006 * x : 0),
        0,
      );
      glass.attributes.uv.setXY(
        i,
        0.5 + points.getX(i) / (left ? 0.178 : 0.188),
        0.5 + points.getY(i) / (left ? 0.126 : 0.094),
      );
    }
    const plane = new T.Mesh(
      glass,
      new T.MeshBasicMaterial({
        map: target.texture,
        side: T.DoubleSide,
        toneMapped: false,
      }),
    );
    plane.position.set(
      left ? 0.826 : 0,
      left ? 0.981 : 1.266,
      left ? 0.437 : 0.169,
    );
    plane.rotation.y = left ? 0.317 : 0;
    plane.frustumCulled = true;
    body.add(plane);
    body.add(cam);
    return { target, cam, plane };
  });
  const footprint = new T.CircleGeometry(1, 48);
  const rim = footprint.attributes.position;
  for (let i = 0; i < rim.count; i++) {
    const shape = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.48);
    rim.setXY(i, shape(rim.getX(i)), shape(rim.getY(i)));
  }
  const shadow = new T.Mesh(
    footprint,
    new T.MeshBasicMaterial({
      color: 0x12161a,
      opacity: 0.43,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  shadow.scale.set(0.92, 1.94, 1);
  body.add(shadow);
  scene.add(body);
  const camera = new T.PerspectiveCamera(66, 1, 0.022, 215);
  body.add(camera);
  let mode = 0,
    frame = 0,
    lastText = "";
  function view(i: number) {
    mode = i;
    for (const name of ["rear", "lower", "nose"]) node(name).visible = i === 2;
    for (const name of [
      "cabin",
      "display",
      "labels",
      "wheelLabel",
      "pivot0",
      "pivot1",
      "pivot2",
      "pivot3",
      "pivot4",
      "pivot5",
    ])
      node(name).visible = i !== 1;
    node("glass").visible = i === 2;
    node("panel").visible = i !== 1;
    node("frame").visible = i !== 1;
    node("paint").visible = i !== 0;
    arms.visible = i === 0;
    hands.forEach((h) => (h.hand.visible = i === 0));
    shadow.visible = i === 2;
    mirrors.forEach((m) => (m.plane.visible = i === 0));
    camera.fov = i === 0 ? 68 : i === 1 ? 66 : 54;
    if (i === 0) {
      camera.position.set(0.352, 1.115, -0.295);
      camera.lookAt(0.265, 0.992, 0.73);
    }
    if (i === 1) {
      camera.position.set(0, 1.13, 0.97);
      camera.lookAt(0, 0.82, 6);
    }
    if (i === 2) {
      camera.position.set(0, 2.34, -5.7);
      camera.lookAt(0, 0.72, 1.15);
    }
    camera.updateProjectionMatrix();
  }
  // Les positions et axes de caméra sont locaux à la caisse.
  function setView(i: number) {
    const yaw = body.rotation.y;
    body.rotation.y = 0;
    const pos = body.position.clone();
    body.position.set(0, 0, 0);
    view(i);
    body.rotation.y = yaw;
    body.position.copy(pos);
  }
  setView(0);
  function update(c: Car, status: string) {
    body.position.set(c.x, 0, c.z);
    body.rotation.y = c.yaw;
    if (mode === 1) return;
    wheel.rotation.z = -c.steer * 2.15;
    wheel.updateMatrix();
    if (mode === 0)
      for (const { arm, hand, start } of hands) {
        end.copy(hand.position).applyMatrix4(wheel.matrix);
        axis.subVectors(end, start);
        arm.scale.y = axis.length();
        arm.position.lerpVectors(start, end, 0.5);
        arm.quaternion.setFromUnitVectors(up, axis.normalize());
      }
    function needle(i: number, a: number) {
      gauges[i].quaternion.copy(zero[i]);
      gauges[i].rotateOnAxis(zAxis, a);
    }
    needle(0, -2.31 + (4.62 * c.rpm) / 8000);
    needle(
      1,
      -2.31 + 4.62 * Math.min(1, Math.max(0, (Math.abs(c.v) * 3.6 - 10) / 240)),
    );
    needle(2, -2.31 + 2.15 * c.fuel);
    needle(3, -2.31 + (2.15 * c.heat) / 140);
    needle(4, (c.heat - 88) * 0.016);
    if (lastText !== status) {
      lastText = status;
      ctx.fillStyle = "#ff9945";
      ctx.fillRect(0, 0, 768, 176);
      ctx.fillStyle = "#391b0f";
      ctx.font = "bold 59px monospace";
      const [time, radio, km] = status.split("|");
      ctx.textAlign = "left";
      ctx.fillText(time, 20, 69);
      ctx.fillText(radio, 20, 149);
      ctx.textAlign = "right";
      ctx.fillText("21°C", 750, 69);
      ctx.fillText(km, 750, 149);
      screen.needsUpdate = true;
    }
  }
  function mirror() {
    if (mode !== 0) return;
    const m = mirrors[frame++ % 2];
    body.updateMatrixWorld(true);
    body.visible = false;
    try {
      renderer.setRenderTarget(m.target);
      renderer.render(scene, m.cam);
    } finally {
      renderer.setRenderTarget(null);
      body.visible = true;
    }
  }
  return {
    camera,
    setView,
    update,
    mirror,
    dispose() {
      body.removeFromParent();
      mirrors.forEach((m) => m.target.dispose());
      screen.dispose();
      texture.dispose();
      release(body);
    },
  };
}
function release(root: T.Object3D) {
  const resources = new Set<{ dispose(): void }>();
  root.traverse((m) => {
    if (m instanceof T.Mesh) {
      resources.add(m.geometry);
      resources.add(m.material);
    }
  });
  resources.forEach((x) => x.dispose());
  root.clear();
}
