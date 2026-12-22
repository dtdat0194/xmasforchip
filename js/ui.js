export function createUI({ onStage, onSnow, onSpin, onComet, onAuto, onCamera, onReset, unlock }) {
  const btn = document.getElementById("guide-btn");
  const guide = document.getElementById("guide");

  function setOpen(open) {
    guide.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    unlock();
    setOpen(guide.hidden);
  });

  guide.addEventListener("click", (e) => {
    e.stopPropagation();
    unlock();
    const row = e.target.closest("[data-action]");
    if (!row) return;
    const action = row.getAttribute("data-action");
    if (action === "stage") onStage(+row.getAttribute("data-stage"));
    if (action === "snow") onSnow();
    if (action === "spin") onSpin();
    if (action === "comet") onComet();
    if (action === "auto") onAuto();
    if (action === "camera") onCamera();
    if (action === "reset") onReset();
  });

  ["pointerdown", "mousedown", "touchstart"].forEach((ev) => {
    btn.addEventListener(ev, (e) => e.stopPropagation());
    guide.addEventListener(ev, (e) => e.stopPropagation());
  });

  return { setOpen, isOpen: () => !guide.hidden };
}
