// The photo just sent shrinks into its step, so it's clear where it went.
export function flyPhoto(photo: Blob, targetId: string) {
  requestAnimationFrame(() => {
    const target = document.getElementById(targetId);
    if (!target || !target.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    target.scrollIntoView({ block: "center" });
    const to = target.getBoundingClientRect();
    const url = URL.createObjectURL(photo);
    const img = new Image();
    img.alt = "";
    img.onerror = () => URL.revokeObjectURL(url);
    img.onload = () => {
      const width = Math.min(window.innerWidth * 0.75, 320);
      const height = (width * img.naturalHeight) / img.naturalWidth;
      Object.assign(img.style, {
        position: "fixed",
        left: `${(window.innerWidth - width) / 2}px`,
        top: `${(window.innerHeight - height) / 2}px`,
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: "16px",
        zIndex: "40",
        pointerEvents: "none",
      });
      document.body.append(img);
      const dx = to.left + to.width / 2 - window.innerWidth / 2;
      const dy = to.top + to.height / 2 - window.innerHeight / 2;
      const end = () => {
        img.remove();
        URL.revokeObjectURL(url);
      };
      const flight = img.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) scale(${to.width / width})`, opacity: 0.4 },
        ],
        { duration: 520, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "forwards" },
      );
      flight.onfinish = end;
      flight.oncancel = end;
    };
    img.src = url;
  });
}
