import Image from "next/image";
import type { ReactNode } from "react";

type HeroPanelProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
  imageSrc?: string | null;
  imageAlt?: string;
  variant?: "default" | "performance" | "amber";
};

const variantStyles = {
  default: "from-card to-surface",
  performance: "from-card to-[#efe0d5]",
  amber: "from-card to-[#f3e9dc]",
};

export function HeroPanel({
  eyebrow,
  title,
  description,
  children,
  imageSrc,
  imageAlt = "",
  variant = "default",
}: HeroPanelProps) {
  return (
    <section
      className={`liftlog-hero-motion relative overflow-hidden rounded-[1.25rem] border border-line bg-gradient-to-br p-4 text-foreground after:absolute after:inset-0 after:pointer-events-none sm:rounded-[1.75rem] sm:p-6 ${variantStyles[variant]}`}
    >

      {imageSrc ? (
        <div className="absolute inset-y-0 right-0 hidden w-[46%] lg:block">
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            priority
            sizes="46vw"
            className="object-cover opacity-45 saturate-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/50 to-transparent" />

        </div>
      ) : null}
      <div className="relative z-10 max-w-3xl">
        <p className="text-[0.68rem] font-black uppercase tracking-[0.24em] text-sun">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-display text-2xl font-black leading-tight tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          {description}
        </p>
        {children}
      </div>
    </section>
  );
}
