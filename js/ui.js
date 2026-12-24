export function createUI({ onStage, onSnow, onComet, onAuto, onCamera, onReset, onMute, unlock }) {
  const btn = document.getElementById("guide-btn");
  const muteBtn = document.getElementById("mute-btn");
  const guide = document.getElementById("guide");

  function paintMute(muted) {
    if (!muteBtn) return;
    muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    muteBtn.setAttribute("aria-label", muted ? "unmute music" : "mute music");
    muteBtn.classList.toggle("muted", muted);
  }

  function setOpen(open) {
    guide.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    unlock();
    setOpen(guide.hidden);
  });

  if (muteBtn) {
    muteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      unlock();
      paintMute(onMute());
    });
  }

  guide.addEventListener("click", (e) => {
    e.stopPropagation();
    unlock();
    const row = e.target.closest("[data-action]");
    if (!row) return;
    const action = row.getAttribute("data-action");
    if (action === "stage") onStage(+row.getAttribute("data-stage"));
    if (action === "snow") onSnow();
    if (action === "comet") onComet();
    if (action === "auto") onAuto();
    if (action === "camera") onCamera();
    if (action === "reset") onReset();
  });

  ["pointerdown", "mousedown", "touchstart"].forEach((ev) => {
    btn.addEventListener(ev, (e) => e.stopPropagation());
    if (muteBtn) muteBtn.addEventListener(ev, (e) => e.stopPropagation());
    guide.addEventListener(ev, (e) => e.stopPropagation());
  });

  return { setOpen, isOpen: () => !guide.hidden, paintMute };
}
