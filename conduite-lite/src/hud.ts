import { road, type Car } from "./physics";
export const el = (id: string) => document.getElementById(id)!;
export function hud(car: Car, signal: AbortSignal) {
  const map = el("chart") as HTMLCanvasElement,
    ctx = map.getContext("2d")!;
  let base = Infinity,
    last = -Infinity,
    speed = -1,
    gear = -1;
  function draw(z: number) {
    base = Math.round(z / 64) * 64;
    ctx.clearRect(0, 0, 960, 960);
    ctx.fillStyle = "#334334";
    ctx.fillRect(0, 0, 960, 960);
    for (let i = -160; i <= 160; i += 16) {
      const x = 480 - road(base + i) * 3;
      ctx.fillStyle = "#737976";
      for (const sign of [-1, 1])
        ctx.fillRect(x + sign * 40 - 10, 480 - i * 3 - 11, 20, 22);
    }
    ctx.beginPath();
    for (let k = -160; k <= 160; k++)
      ctx.lineTo(480 - road(base + k) * 3, 480 - k * 3);
    ctx.lineWidth = 28;
    ctx.strokeStyle = "#1b2835";
    ctx.stroke();
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#ffda78";
    ctx.stroke();
  }
  function update(t: number) {
    const v = Math.round(Math.abs(car.v) * 3.6);
    if (speed !== v) {
      speed = v;
      el("speed").textContent = String(v);
    }
    if (gear !== car.gear) {
      gear = car.gear;
      el("ratio").textContent = String(gear || "R");
    }
    if (t - last < 65) return;
    last = t;
    if (Math.abs(base - car.z) > 50) draw(car.z);
    map.style.transform =
      "rotate(" +
      car.yaw +
      "rad) translate(" +
      (car.x * 100) / 320 +
      "%," +
      ((car.z - base) * 100) / 320 +
      "%)";
  }
  let audio: AudioContext | undefined,
    player: HTMLAudioElement | undefined,
    url = "";
  const input = el("track") as HTMLInputElement;
  const set = (id: string, action: () => void) =>
    el(id).addEventListener("click", action, { signal });
  function panel(id: string) {
    el(id).hidden = !el(id).hidden;
    el(id === "tips" ? "music" : "tips").hidden = true;
  }
  set("radio", () => panel("music"));
  set("help", () => panel("tips"));
  set("map", () => el("location").classList.toggle("large"));
  set("controls", () => {
    document.body.classList.toggle("touch", elFooter.hidden);
    elFooter.hidden = !elFooter.hidden;
  });
  const elFooter = document.querySelector("footer")!;
  set("gear", () => {
    car.auto = !car.auto;
    el("gear").textContent = car.auto ? "Boîte auto" : "Manuelle";
  });
  set("power", () => {
    car.power = car.power === 177 ? 205 : car.power === 205 ? 145 : 177;
    el("power").textContent = car.power + " ch";
  });
  set("less", () => car.shift(-1));
  set("more", () => car.shift(1));
  set("reset", () => car.reset());
  const volume = el("volume") as HTMLInputElement;
  const play = async () => {
    if (!player) return;
    try {
      await audio?.resume();
      await player.play();
    } catch {
      el("station").textContent = "Lecture indisponible";
    }
  };
  input.addEventListener(
    "change",
    () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!player) {
        audio = new AudioContext();
        player = new Audio();
        audio.createMediaElementSource(player).connect(audio.destination);
      }
      player.pause();
      URL.revokeObjectURL(url);
      url = URL.createObjectURL(file);
      player.volume = +volume.value;
      player.src = url;
      el("station").textContent = file.name;
      void play();
    },
    { signal },
  );
  volume.addEventListener(
    "input",
    () => {
      if (player) player.volume = +volume.value;
    },
    { signal },
  );
  set("play", () => {
    if (player?.paused) void play();
    else player?.pause();
  });
  set("mute", () => {
    if (player) {
      player.muted = !player.muted;
      el("mute").textContent = player.muted ? "Muet" : "Son";
    } else el("music").hidden = false;
  });
  return {
    update,
    status: () =>
      !player || player.paused
        ? "AUDIO OFF"
        : player.muted
          ? "MUET"
          : "FM LOCAL",
    pause() {
      player?.pause();
      void audio?.suspend();
    },
    dispose() {
      player?.pause();
      player?.removeAttribute("src");
      player?.load();
      void audio?.close();
      URL.revokeObjectURL(url);
      input.value = "";
      el("station").textContent = "Choisir un fichier";
      for (const id of ["music", "tips"]) el(id).hidden = true;
      el("gear").textContent = "Boîte auto";
      el("power").textContent = "177 ch";
      el("mute").textContent = "Son";
      el("location").classList.remove("large");
    },
  };
}
