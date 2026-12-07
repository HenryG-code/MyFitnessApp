import { fitnessImages } from "@/src/lib/visuals/fitness-images";
import { Activity, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

type AuthPageShellProps = {
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  children: ReactNode;
};

export function AuthPageShell({
  title,
  subtitle,
  imageSrc,
  imageAlt,
  children,
}: AuthPageShellProps) {
  return (
    <main className="min-h-screen overflow-hidden px-4 py-6 sm:px-6 lg:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-7xl overflow-hidden rounded-[2.4rem] border border-line bg-card xl:grid-cols-[0.92fr_1.08fr]">
        <section className="flex items-center px-5 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-md">
            <Link href="/dashboard" className="inline-flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-full bg-surface text-accent">
                <Activity className="size-5" />
              </span>
              <span>
                <span className="block font-display text-xl font-black">
                  My Fitness App
                </span>
              </span>
            </Link>

            <div className="mt-10">
              <h1 className="mt-3 assistant-title text-foreground">
                {title}
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted">{subtitle}</p>

              <div className="mt-5 flex items-center gap-2 text-xs font-medium text-muted">
                <ShieldCheck className="size-4 text-accent" />
                Your fitness data stays private to your account.
              </div>

              {children}
            </div>
          </div>
        </section>

        <section className="relative hidden min-h-full overflow-hidden xl:block">
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            priority
            sizes="54vw"
            className="object-cover object-center sepia-[.12] saturate-[.8]"
          />
        </section>
      </div>
    </main>
  );
}

export const authImages = {
  login: fitnessImages.strengthTraining,
  register: fitnessImages.studioMobility,
};
