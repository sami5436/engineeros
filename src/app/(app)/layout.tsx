import { auth, signOut } from "@/auth";
import { AppShell } from "@/components/shell/app-shell";
import { getStreak } from "@/lib/data";
import { requireUserId } from "@/lib/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const userId = await requireUserId();
  const [session, streak] = await Promise.all([auth(), getStreak(userId)]);
  return (
    <AppShell
      user={{ name: session?.user?.name ?? null, image: session?.user?.image ?? null }}
      streak={streak.current}
      signOutAction={async () => {
        "use server";
        await signOut({ redirectTo: "/login" });
      }}
    >
      {children}
    </AppShell>
  );
}
