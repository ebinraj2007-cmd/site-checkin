const COLORS = ["#0f766e", "#5eead4", "#f59e0b", "#059669", "#fde68a"];

// One small burst when a job is finished. Nothing to wait for, and gone in a second.
export function confetti() {
  if (!document.body.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, { position: "fixed", inset: "0", overflow: "hidden", pointerEvents: "none", zIndex: "45" });
  document.body.append(layer);
  for (let i = 0; i < 36; i++) {
    const bit = document.createElement("span");
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const reach = 140 + Math.random() * 220;
    const x = Math.cos(angle) * reach;
    const y = Math.sin(angle) * reach;
    const spin = (Math.random() - 0.5) * 900;
    Object.assign(bit.style, {
      position: "absolute",
      left: "50%",
      top: "60%",
      width: "8px",
      height: i % 3 ? "12px" : "8px",
      borderRadius: i % 3 ? "2px" : "50%",
      background: COLORS[i % COLORS.length],
    });
    layer.append(bit);
    bit.animate(
      [
        { transform: "translate(0, 0) scale(0.4)", opacity: 1, easing: "cubic-bezier(0.1, 0.7, 0.3, 1)" },
        { transform: `translate(${x}px, ${y}px) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.45, easing: "ease-in" },
        { transform: `translate(${x * 1.25}px, ${y + 260}px) rotate(${spin}deg)`, opacity: 0 },
      ],
      { duration: 1100 + Math.random() * 400, fill: "forwards" },
    );
  }
  setTimeout(() => layer.remove(), 1600);
}
