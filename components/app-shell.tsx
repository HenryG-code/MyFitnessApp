"use client";

import { LogoutButton } from "@/components/auth/logout-button";
import { NotificationCoordinator } from "@/components/notifications/notification-coordinator";
import { BackToTopButton } from "@/components/ui/back-to-top-button";
import { getUserDisplayName } from "@/src/lib/auth/user";
import { createBrowserSupabaseClient } from "@/src/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { Activity, Dumbbell, Home, LayoutGrid, TrendingUp } from "lucide-react";
import { ActiveWorkoutProvider } from "@/components/workout-mode/active-workout-context";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const destinations = [
  { label: "Today", href: "/dashboard", icon: Home, routes: ["/dashboard"] },
  { label: "Train", href: "/workouts", icon: Dumbbell, routes: ["/workouts", "/training-plan", "/running-plan", "/warm-up"] },
  { label: "Progress", href: "/progress", icon: TrendingUp, routes: ["/progress", "/body", "/weight", "/report"] },
  { label: "More", href: "/more", icon: LayoutGrid, routes: ["/more", "/habits", "/recipes", "/meal-planner", "/grocery-list", "/settings"] },
];

function Navigation({ pathname, mobile = false }: { pathname: string; mobile?: boolean }) {
  return (
    <nav aria-label="Primary" className={mobile ? "assistant-tabs" : "assistant-rail"}>
      {destinations.map(({ label, href, icon: Icon, routes }) => (
        <Link key={href} href={href}
          aria-current={routes.some(route => pathname === route || pathname.startsWith(route + "/")) ? "page" : undefined}>
          <Icon size={20} aria-hidden="true" />{label}
        </Link>
      ))}
    </nav>
  );
}

function getInitials(name: string, email?: string) {
  const source = name.trim() || email?.trim() || "My Fitness App User";
  const words = source.split(/\s+/).filter(Boolean);

  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

function UserAvatar({
  avatarUrl,
  userName,
  email,
  size = "md",
}: {
  avatarUrl: string | null;
  userName: string;
  email?: string;
  size?: "sm" | "md";
}) {
  const sizeClassName = size === "sm" ? "size-11" : "size-14";
  const textClassName = size === "sm" ? "text-sm" : "text-xl";

  return (
    <span
      className={`relative grid ${sizeClassName} shrink-0 place-items-center overflow-hidden rounded-2xl border border-accent/25 bg-accent/10 font-display font-black text-accent`}
    >
      {avatarUrl ? (
        <Image
          src={avatarUrl}
          alt={`${userName} avatar`}
          fill
          sizes="56px"
          className="object-cover"
        />
      ) : (
        <span className={textClassName}>{getInitials(userName, email)}</span>
      )}
    </span>
  );
}

export function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user: User;
}) {
  const pathname = usePathname();
  const userName = getUserDisplayName(user);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  useEffect(() => {
    let isMounted = true;
    const supabase = createBrowserSupabaseClient();

    supabase
      .from("profiles")
      .select("avatar_url")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (isMounted) {
          setAvatarUrl(data?.avatar_url ?? null);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [user.id]);

  useEffect(() => {
    function handleAvatarUpdated(event: Event) {
      const customEvent = event as CustomEvent<{ avatarUrl: string | null }>;
      setAvatarUrl(customEvent.detail.avatarUrl);
    }

    window.addEventListener("liftlog-avatar-updated", handleAvatarUpdated);

    return () => {
      window.removeEventListener("liftlog-avatar-updated", handleAvatarUpdated);
    };
  }, []);

  return (
    <div className="min-h-screen text-foreground">
      <NotificationCoordinator />
      <aside hidden={pathname === "/workouts/live"} inert={pathname === "/workouts/live"} className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface/80 px-4 py-5 backdrop-blur-xl lg:flex">
        <Link href="/dashboard" className="flex items-center gap-3 px-2">
          <span className="grid size-10 place-items-center rounded-xl bg-accent text-white shadow-[0_6px_20px_rgba(240,71,46,0.35)]">
            <Activity className="size-5" />
          </span>
          <span>
            <span className="block font-display text-lg font-black tracking-tight">
              My Fitness App
            </span>
          </span>
        </Link>

        <Navigation pathname={pathname} />
        <div className="mt-auto">
          <div className="rounded-xl border border-line bg-white/[0.02] p-3">
            <div className="flex items-center gap-3">
              <UserAvatar
                avatarUrl={avatarUrl}
                userName={userName}
                email={user.email}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-black">{userName}</p>
                {user.email ? (
                  <p className="truncate text-[0.7rem] font-medium text-ink-dim">
                    {user.email}
                  </p>
                ) : null}
              </div>
            </div>
            <LogoutButton className="mt-3 w-full rounded-xl border border-line bg-transparent text-xs text-muted hover:bg-white/[0.06] hover:text-foreground" />
          </div>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-4 sm:px-6 lg:ml-64 lg:w-[calc(100%-16rem)] lg:px-8 lg:pb-10 lg:pt-6">
        <header inert={pathname === "/workouts/live"} className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-accent text-white shadow-[0_6px_20px_rgba(240,71,46,0.3)]">
              <Activity className="size-[1.05rem]" />
            </span>
            <span className="font-display text-base font-black tracking-tight">
              My Fitness App
            </span>
          </Link>
        </header>
        <ActiveWorkoutProvider key={user.id}>{children}</ActiveWorkoutProvider>
      </main>
      {pathname !== "/workouts/live" && <BackToTopButton />}
      {pathname !== "/workouts/live" && <Navigation pathname={pathname} mobile />}
    </div>
  );
}
