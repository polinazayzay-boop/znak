const motion = matchMedia("(prefers-reduced-motion: reduce)");
for (const group of document.querySelectorAll("[data-switch]")) {
  const buttons = [...group.querySelectorAll("[data-pick]")];
  const panels = [...group.querySelectorAll("[data-panel]")];
  const select = (index) => {
    group.dataset.state = String(index);
    for (const [i, button] of buttons.entries()) button.setAttribute("aria-pressed", String(i === index));
    for (const panel of panels) panel.hidden = Number(panel.dataset.panel) !== index;
  };
  for (const [index, button] of buttons.entries()) {
    button.addEventListener("click", () => select(index));
    button.addEventListener("keydown", (event) => {
      const shifts = { ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1 };
      let target;
      if (event.key === "Home") target = 0;
      else if (event.key === "End") target = buttons.length - 1;
      else if (event.key in shifts) target = (index + shifts[event.key] + buttons.length) % buttons.length;
      else return;
      event.preventDefault();
      select(target);
      buttons[target].focus();
    });
  }
}

const reel = document.querySelector("[data-reel]");
if (reel && "IntersectionObserver" in window) {
  const objects = [...reel.querySelectorAll("[data-object]")];
  const dwell = 690;
  let index = 0;
  let timer;
  let visible = false;

  function advance() {
    objects[index].removeAttribute("data-visible");
    index = (index + 1) % objects.length;
    objects[index].setAttribute("data-visible", "");
  }
  function updatePlayback() {
    clearInterval(timer);
    if (visible && !motion.matches && !document.hidden) timer = setInterval(advance, dwell);
  }

  Promise.all(objects.map(el => el.querySelector("img").decode().catch(() => {}))).then(() => {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .26;
      updatePlayback();
    }, { threshold: .26 });
    observer.observe(reel);
  });
  motion.addEventListener("change", updatePlayback);
  document.addEventListener("visibilitychange", updatePlayback);
}

if ("IntersectionObserver" in window) {
  const observers = new IntersectionObserver((items) => {
    for (const item of items) {
      if (!item.isIntersecting) continue;
      item.target.dataset.arrived = "";
      observers.unobserve(item.target);
    }
  }, {threshold:.1});
  for (const el of document.querySelectorAll("[data-reveal]")) observers.observe(el);
}

const cover = document.querySelector("[data-cover]");
const header = document.querySelector(".masthead");
const scrollLines = [...document.querySelectorAll("[data-scroll-line]")];
const clamp = (value) => Math.max(0, Math.min(1, value));
const easeReveal = (value) => 1 - (1 - value) ** 2;

let frame;
function paint() {
  frame = undefined;
  header.toggleAttribute("data-scrolled", scrollY > 26);
  if (cover) {
    const ratio = motion.matches ? 0 : clamp(-cover.getBoundingClientRect().top / (innerHeight * .59));
    cover.style.setProperty("--cover-progress", ratio.toFixed(3));
  }
  if (motion.matches || !scrollLines.length) return;
  const span = Math.min(innerHeight * .24, 200);
  const values = scrollLines.map(line => easeReveal(clamp((innerHeight * .96 - line.getBoundingClientRect().top) / span)));
  for (const [index, line] of scrollLines.entries()) line.style.setProperty("--line-enter", values[index].toFixed(3));
}
function requestPaint() {
  frame ??= requestAnimationFrame(paint);
}
for (const event of ["scroll", "resize"]) addEventListener(event, requestPaint, {passive:true});
motion.addEventListener("change", requestPaint);
requestPaint();
