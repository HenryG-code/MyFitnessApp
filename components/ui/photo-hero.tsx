import Image from "next/image";
import type { ReactNode } from "react";

export function PhotoHero({
  src,
  className,
  children,
}: {
  src: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <section className={`photo-hero ${className}`}>
      <Image src={src} alt="" fill preload sizes="(max-width: 639px) calc(100vw - 32px), 864px" />
      <div className="photo-hero-content">{children}</div>
    </section>
  );
}
