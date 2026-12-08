"use client";

import { ActiveWorkoutProvider } from "@/components/workout-mode/active-workout-context";
import { AppShell } from "@/components/app-shell";
import {
  createBrowserSupabaseClient,
  hasSupabaseEnv,
} from "@/src/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [isChecking, setIsChecking] = useState(hasSupabaseEnv);
  useEffect(() => {
    if (!hasSupabaseEnv) {
      router.replace("/login");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    let isMounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) {
        return;
      }

      if (error || !data.session?.user) {
        setIsChecking(false);
        router.replace("/login");
        return;
      }

      setUser(data.session.user);
      setIsChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUser(null);
        setIsChecking(false);
        router.replace("/login");
        return;
      }

      setUser(session.user);
      setIsChecking(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  if (isChecking || !user) {
    return <main className="grid min-h-screen place-items-center" role="status">Checking your session…</main>;
  }

  return (
    <ActiveWorkoutProvider key={user.id}>
      {pathname === "/onboarding" ? children : <AppShell user={user}>{children}</AppShell>}
    </ActiveWorkoutProvider>
  );
}
