export const road = (z: number) =>
  16 * Math.sin(z * 0.019) + 6 * Math.sin(z * 0.041);
export const slope = (z: number) =>
  0.304 * Math.cos(z * 0.019) + 0.246 * Math.cos(z * 0.041);
const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x));
const ratios = [-3.33, 3.46, 1.87, 1.36, 1.05, 0.86];
export class Car {
  x = -1.52;
  z = 0;
  yaw = Math.atan(slope(0));
  v = 0;
  rpm = 850;
  steer = 0;
  gear = 1;
  auto = true;
  power = 177;
  km = 0;
  fuel = 0.84;
  heat = 24;
  cooldown = 0;
  reset() {
    this.x = -1.52;
    this.z = 0;
    this.yaw = Math.atan(slope(0));
    this.gear = 1;
    this.steer = this.v = this.cooldown = 0;
    this.rpm = 850;
  }
  shift(dir: number) {
    if (this.auto || this.cooldown > 0) return;
    const next = clamp(this.gear + dir, 0, 5);
    if (
      ((!next || !this.gear) && Math.abs(this.v) > 0.4) ||
      Math.abs(this.v * ratios[next]) * 136 > 7550
    )
      return;
    this.gear = next;
    this.cooldown = 0.18;
  }
  step(dt: number, k: Set<string>) {
    dt = clamp(dt, 0, 0.05);
    const gas = k.has("up"),
      brake = k.has("down"),
      hand = k.has("hand");
    const s = Math.abs(this.v);
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.auto && !hand) {
      if (s < 0.28 && (gas || brake)) this.gear = gas ? 1 : 0;
      else if (!this.cooldown && this.gear) {
        const g = this.gear;
        if (this.rpm > 6550 && g < 5) this.gear++;
        else if (this.rpm < 2300 && g > 1) this.gear--;
        if (g !== this.gear) this.cooldown = 0.21;
      }
    }
    const ratio = ratios[this.gear],
      demand = this.auto && !this.gear ? brake : gas;
    const stopping = hand || (this.auto && !this.gear ? gas : brake);
    this.rpm +=
      (clamp(Math.abs(s * ratio * 136), demand ? 1540 : 850, 7600) - this.rpm) *
      Math.min(1, dt * 11);
    const torque =
      ((1 - 0.35 * ((this.rpm - 4700) / 4200) ** 2) * this.power) / 177;
    const force =
      demand && !stopping && this.rpm < 7420 && !this.cooldown && this.fuel > 0
        ? ratio * 1.94 * torque
        : 0;
    this.v += force * dt;
    const drag =
      (hand
        ? 12
        : stopping
          ? 9.8
          : 0.16 + 0.00043 * s * s + (demand ? 0 : 0.32)) * dt;
    this.v = Math.sign(this.v) * Math.max(0, Math.abs(this.v) - drag);
    const target =
      (Number(k.has("left")) - Number(k.has("right"))) *
      (0.55 / (1 + 0.012 * s * s));
    this.steer += (target - this.steer) * (1 - Math.exp(-dt * 9));
    this.yaw += ((this.v * Math.tan(this.steer)) / 2.442) * dt;
    this.z += this.v * Math.cos(this.yaw) * dt;
    this.x += this.v * Math.sin(this.yaw) * dt;
    const dx = this.x - road(this.z);
    if (Math.abs(dx) > 3.16) {
      this.x = road(this.z) + Math.sign(dx) * 3.15;
      this.v *= 0.42;
      const tangent = Math.atan(slope(this.z));
      this.yaw = tangent + (Math.cos(this.yaw - tangent) < 0 ? Math.PI : 0);
    }
    this.km += (s * dt) / 1000;
    this.fuel = Math.max(0, this.fuel - dt * (demand ? 0.00009 : 0.000007));
    this.heat += (88 - this.heat) * dt * 0.012;
  }
}
