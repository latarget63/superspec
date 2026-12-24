const keys: Record<string, string> = {
  z: "up",
  w: "up",
  arrowup: "up",
  s: "down",
  arrowdown: "down",
  q: "left",
  a: "left",
  arrowleft: "left",
  d: "right",
  arrowright: "right",
  " ": "hand",
};
export function controls(signal: AbortSignal, shift: (n: number) => void) {
  const held = new Set<string>(),
    pointers = new Map<number, string>(),
    physical = new Set<string>();
  const sync = () => {
    held.clear();
    for (const k of physical) held.add(keys[k]);
    for (const k of pointers.values()) held.add(k);
  };
  const clear = () => {
    physical.clear();
    pointers.clear();
    sync();
  };
  for (const type of ["keydown", "keyup"] as const)
    window.addEventListener(
      type,
      (e) => {
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        const k = e.key.toLowerCase(),
          down = type === "keydown";
        if (down && !e.repeat && (k === "e" || k === "r"))
          shift(k === "e" ? 1 : -1);
        if (!keys[k]) return;
        e.preventDefault();
        if (down) physical.add(k);
        else physical.delete(k);
        sync();
      },
      { signal },
    );
  document.querySelectorAll<HTMLElement>("[data-key]").forEach((b) => {
    b.addEventListener(
      "pointerdown",
      (e) => {
        b.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, b.dataset.key!);
        sync();
      },
      { signal },
    );
    b.addEventListener(
      "lostpointercapture",
      (e) => {
        pointers.delete(e.pointerId);
        sync();
      },
      { signal },
    );
  });
  window.addEventListener("blur", clear, { signal });
  return { held, clear };
}
