import "./style.css";
import * as T from "three";

import { cockpit } from "./cockpit";
import { village } from "./village";
import { Car } from "./physics";
import { controls } from "./input";
import { hud, el } from "./hud";

async function start() {
  el("intro").hidden = false;
  el("start").hidden = true;
  el("message").textContent = "Préparation du cockpit…";
  const abort = new AbortController(),
    signal = abort.signal;
  const scene = new T.Scene(),
    car = new Car();
  let r: T.WebGLRenderer | undefined,
    rc: Awaited<ReturnType<typeof cockpit>> | undefined;
  let world: ReturnType<typeof village> | undefined,
    ui: ReturnType<typeof hud> | undefined;
  let skyMap: T.Texture | undefined,
    env: T.WebGLRenderTarget | undefined,
    frame = 0,
    last = 0,
    mode = 0,
    dirty = 2,
    clock = -1,
    text = "";
  function dispose(message = "Session terminée") {
    if (signal.aborted) return;
    abort.abort();
    cancelAnimationFrame(frame);
    ui?.dispose();
    world?.dispose();
    rc?.dispose();
    scene.clear();
    scene.environment = null;
    skyMap?.dispose();
    env?.dispose();
    if (r) {
      r.dispose();
      r.forceContextLoss();
      r.domElement.remove();
    }
    el("hud").hidden = true;
    el("intro").hidden = false;
    el("message").textContent = message;
    el("start").hidden = false;
    delete (window as any).liteStats;
  }
  try {
    const renderer = (r = new T.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    }));
    renderer.info.autoReset = false;
    el("stage").append(renderer.domElement);
    scene.background = new T.Color(0xa6d7f4);
    scene.fog = new T.Fog(0xc9ddea, 58, 185);
    const sun = new T.DirectionalLight(0xffeed9, 2.18);
    sun.position.set(6, 9, 3);
    scene.add(sun, new T.HemisphereLight(0xe4f0ff, 0xd3c4ab, 1.58));
    const sky = document.createElement("canvas");
    sky.width = 256;
    sky.height = 128;
    const ctx = sky.getContext("2d")!,
      gradient = ctx.createLinearGradient(0, 0, 0, 128);
    gradient.addColorStop(0, "#6da9df");
    gradient.addColorStop(0.49, "#eff8ff");
    gradient.addColorStop(0.52, "#78885b");
    gradient.addColorStop(1, "#49474b");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#fffae7";
    ctx.fillRect(61, 23, 20, 19);
    const source = new T.CanvasTexture(sky);
    source.colorSpace = T.SRGBColorSpace;
    const pmrem = new T.PMREMGenerator(renderer);
    try {
      env = pmrem.fromEquirectangular(source);
      scene.environment = env.texture;
    } finally {
      source.dispose();
      pmrem.dispose();
    }
    const backdrop = document.createElement("canvas");
    backdrop.width = 4;
    backdrop.height = 128;
    const bc = backdrop.getContext("2d")!,
      skyGrad = bc.createLinearGradient(0, 0, 0, 128);
    skyGrad.addColorStop(0, "#73b5ec");
    skyGrad.addColorStop(0.46, "#dfecf2");
    skyGrad.addColorStop(1, "#93b576");
    bc.fillStyle = skyGrad;
    bc.fillRect(0, 0, 4, 128);
    skyMap = new T.CanvasTexture(backdrop);
    skyMap.colorSpace = T.SRGBColorSpace;
    scene.background = skyMap;
    const drive = (rc = await cockpit(renderer, scene));
    const road = (world = village(
      scene,
      renderer.capabilities.getMaxAnisotropy(),
    ));
    const dash = (ui = hud(car, signal)),
      input = controls(signal, (n) => car.shift(n));
    const camera = drive.camera;
    const size = () => {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(innerWidth, innerHeight);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      dirty = 2;
    };
    size();
    window.addEventListener("resize", size, { signal });
    el("view").addEventListener(
      "click",
      () => {
        mode = (mode + 1) % 3;
        drive.setView(mode);
        dirty = 2;
      },
      { signal },
    );
    el("quit").addEventListener("click", () => dispose(), { signal });
    document.addEventListener(
      "click",
      () => {
        dirty = 2;
      },
      { signal },
    );
    window.addEventListener("pagehide", () => dispose(), { signal });
    renderer.domElement.addEventListener(
      "webglcontextlost",
      () => dispose("Contexte graphique interrompu."),
      { signal },
    );
    const stats = {
      calls: 0,
      triangles: 0,
      textures: 0,
      geometries: 0,
      frames: 0,
      dt: 0,
    };
    (window as any).liteStats = stats;
    function tick(now: number) {
      if (document.hidden || signal.aborted) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const moving =
        !!input.held.size ||
        Math.abs(car.v) > 0.0001 ||
        Math.abs(car.steer) > 0.0001 ||
        Math.abs(car.rpm - 850) > 1;
      car.step(dt, input.held);
      const sec = Math.floor(now / 1000);
      if (sec !== clock || dirty) {
        clock = sec;
        const next =
          new Date().toTimeString().slice(0, 5) +
          "|" +
          dash.status() +
          "|" +
          car.km.toFixed(1) +
          " km";
        if (next !== text) {
          dirty = 2;
          text = next;
        }
      }
      if (moving || dirty > 0 || now % 2000 < dt * 1000) {
        if (moving) dirty = 2;
        else dirty = Math.max(0, dirty - 1);
        renderer.info.reset();
        road.update(car.z);
        drive.update(car, text);
        drive.mirror();
        renderer.render(scene, camera);
        dash.update(now);
        const { render, memory } = renderer.info;
        Object.assign(stats, {
          calls: render.calls,
          triangles: render.triangles,
          textures: memory.textures,
          geometries: memory.geometries,
          frames: stats.frames + 1,
          dt,
        });
      }
      frame = requestAnimationFrame(tick);
    }
    document.addEventListener(
      "visibilitychange",
      () => {
        cancelAnimationFrame(frame);
        last = 0;
        input.clear();
        if (document.hidden) dash.pause();
        else {
          dirty = 2;
          frame = requestAnimationFrame(tick);
        }
      },
      { signal },
    );
    el("intro").hidden = true;
    el("hud").hidden = false;
    if (!document.hidden) frame = requestAnimationFrame(tick);
  } catch (e) {
    console.error(e);
    dispose(
      "WebGL 2 ou ressources indisponibles. Vérifie la connexion et l’accélération graphique.",
    );
  }
}
el("start").onclick = start;
void start();
