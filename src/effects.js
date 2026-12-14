import { PLANE_SVG } from "./constants.js";

export function createWindowEffects({ els, getScene, reduceMotion, onThunder }) {
  const { pane, stars, rain, snow, flash, bolt, plantWrap } = els;
  let flashTimer = 0;
  let meteorTimer = 0;
  let parallaxRaf = 0;
  let targetX = 0;
  let targetY = 0;

  function makeStars() {
    for (let i = 0; i < 16; i += 1) {
      const star = document.createElement("i");
      let left = 4 + Math.random() * 92;
      let top = 3 + Math.random() * 30;
      if (left > 58 && left < 76 && top < 22) top += 20;
      star.style.left = `${left.toFixed(1)}%`;
      star.style.top = `${top.toFixed(1)}%`;
      star.style.setProperty("--s", `${(2.2 + Math.random() * 2).toFixed(1)}px`);
      star.style.setProperty("--o", (0.45 + Math.random() * 0.5).toFixed(2));
      star.style.setProperty("--d", `${(3 + Math.random() * 4).toFixed(1)}s`);
      star.style.setProperty("--delay", `${(-Math.random() * 6).toFixed(1)}s`);
      stars.appendChild(star);
    }
  }

  function fillDrops(container, amount, className, quiet) {
    for (let i = 0; i < amount; i += 1) {
      const drop = document.createElement("i");
      drop.style.left = `${(Math.random() * 104 - 2).toFixed(1)}%`;
      if (className === "drop") {
        drop.style.setProperty("--w", `${(1.6 + Math.random() * 2.2).toFixed(1)}px`);
        drop.style.setProperty("--h", `${Math.round(30 + Math.random() * 44)}px`);
        drop.style.setProperty("--o", (0.4 + Math.random() * 0.45).toFixed(2));
      } else {
        drop.style.setProperty("--s", `${(4 + Math.random() * 6).toFixed(1)}px`);
        drop.style.setProperty("--dx", `${Math.round(Math.random() * 44 - 22)}px`);
        drop.style.setProperty("--o", (0.6 + Math.random() * 0.4).toFixed(2));
      }
      if (quiet) {
        drop.style.top = `${(Math.random() * 100).toFixed(1)}%`;
        drop.style.animation = "none";
        if (className === "drop") drop.style.transform = "rotate(13deg)";
      } else {
        const duration = className === "flake" ? 7 + Math.random() * 7 : 0.8 + Math.random() * 0.9;
        drop.style.setProperty("--d", `${duration.toFixed(2)}s`);
        drop.style.setProperty("--delay", `${(-Math.random() * 9).toFixed(2)}s`);
      }
      container.appendChild(drop);
    }
  }

  function ensureWeather(kind) {
    if (pane.dataset.bits === kind) return;
    pane.dataset.bits = kind;
    rain.replaceChildren();
    snow.replaceChildren();
    const quiet = reduceMotion();
    if (kind === "rain" || kind === "thunder") fillDrops(rain, quiet ? 18 : 46, "drop", quiet);
    if (kind === "snow") fillDrops(snow, quiet ? 16 : 38, "flake", quiet);
  }

  function strike() {
    const x = 16 + Math.random() * 68;
    pane.style.setProperty("--bolt-x", `${x.toFixed(1)}%`);
    flash.classList.remove("on");
    bolt.classList.remove("on");
    void flash.getBoundingClientRect();
    flash.classList.add("on");
    bolt.classList.add("on");
    onThunder();
  }

  function scheduleFlash(first) {
    window.clearTimeout(flashTimer);
    if (getScene().kind !== "thunder" || reduceMotion() || document.visibilityState !== "visible") return;
    const wait = first ? 1200 + Math.random() * 2400 : 4500 + Math.random() * 9000;
    flashTimer = window.setTimeout(() => {
      strike();
      scheduleFlash(false);
    }, wait);
  }

  function spawnMeteor() {
    if (reduceMotion() || document.visibilityState !== "visible") return;
    const scene = getScene();
    if (scene.phase !== "night" || scene.kind !== "clear") return;
    const meteor = document.createElement("span");
    meteor.className = "meteor";
    meteor.style.left = `${(18 + Math.random() * 58).toFixed(1)}%`;
    meteor.style.top = `${(6 + Math.random() * 22).toFixed(1)}%`;
    stars.appendChild(meteor);
    window.setTimeout(() => meteor.remove(), 1400);
  }

  function scheduleMeteor(first) {
    window.clearTimeout(meteorTimer);
    const scene = getScene();
    if (scene.phase !== "night" || scene.kind !== "clear" || reduceMotion() || document.visibilityState !== "visible") return;
    const wait = first ? 9000 + Math.random() * 11000 : 18000 + Math.random() * 20000;
    meteorTimer = window.setTimeout(() => {
      spawnMeteor();
      scheduleMeteor(false);
    }, wait);
  }

  function fly(fromEl, toEl) {
    if (reduceMotion()) return;
    const plane = document.createElement("div");
    plane.className = "plane";
    plane.innerHTML = PLANE_SVG;
    document.body.appendChild(plane);
    const from = fromEl.getBoundingClientRect();
    const to = toEl.getBoundingClientRect();
    const animation = plane.animate(
      [
        { transform: `translate(${from.left + from.width / 2}px, ${from.top}px) rotate(-12deg) scale(1)`, opacity: 1 },
        { transform: `translate(${to.left + to.width * 0.42}px, ${to.top + to.height * 0.32}px) rotate(-22deg) scale(0.8)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${to.right - 40}px, ${to.top + 20}px) rotate(18deg) scale(0.3)`, opacity: 0 },
      ],
      { duration: 1200, easing: "ease-in-out", fill: "forwards" },
    );
    animation.onfinish = () => plane.remove();
  }

  function drip() {
    if (reduceMotion()) return;
    for (let i = 0; i < 7; i += 1) {
      const drop = document.createElement("i");
      drop.className = "drip";
      drop.style.left = `${(22 + Math.random() * 38).toFixed(1)}%`;
      drop.style.animationDelay = `${(i * 0.09 + Math.random() * 0.08).toFixed(2)}s`;
      plantWrap.append(drop);
      window.setTimeout(() => drop.remove(), 1600);
    }
  }

  function bindParallax() {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const commit = () => {
      parallaxRaf = 0;
      pane.style.setProperty("--px", `${targetX.toFixed(2)}px`);
      pane.style.setProperty("--py", `${targetY.toFixed(2)}px`);
    };
    window.addEventListener(
      "pointermove",
      (event) => {
        if (reduceMotion() || document.visibilityState !== "visible") return;
        const nx = (event.clientX / window.innerWidth - 0.5) * 2;
        const ny = (event.clientY / window.innerHeight - 0.5) * 2;
        targetX = -nx * 6;
        targetY = -ny * 4;
        if (!parallaxRaf) parallaxRaf = requestAnimationFrame(commit);
      },
      { passive: true },
    );
    document.addEventListener("pointerleave", () => {
      targetX = 0;
      targetY = 0;
      if (!parallaxRaf) parallaxRaf = requestAnimationFrame(commit);
    });
  }

  function pause() {
    window.clearTimeout(flashTimer);
    window.clearTimeout(meteorTimer);
  }

  function resume() {
    scheduleFlash(true);
    scheduleMeteor(true);
  }

  return {
    makeStars,
    ensureWeather,
    scheduleFlash,
    scheduleMeteor,
    fly,
    drip,
    bindParallax,
    pause,
    resume,
  };
}
