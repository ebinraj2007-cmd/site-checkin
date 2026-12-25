"use client";

// An image that shimmers until it has arrived. Marks the element itself, so a picture the
// browser already had never flashes.
export function SmoothImage({ src, alt, className = "", lazy = false }: { src: string; alt: string; className?: string; lazy?: boolean }) {
  const arrived = (el: HTMLImageElement) => {
    el.dataset.loaded = "1";
  };
  return (
    // eslint-disable-next-line @next/next/no-img-element -- private, auth-checked image
    <img
      src={src}
      alt={alt}
      loading={lazy ? "lazy" : undefined}
      ref={(el) => {
        if (el?.complete) arrived(el);
      }}
      onLoad={(e) => arrived(e.currentTarget)}
      onError={(e) => arrived(e.currentTarget)}
      className={`photo ${className}`}
    />
  );
}
