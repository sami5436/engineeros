import { auth, signOut } from "@/auth";
import { AppShell } from "@/components/shell/app-shell";
import { getStreak } from "@/lib/data";
import { getRank } from "@/lib/game";
import { requireUserId } from "@/lib/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const userId = await requireUserId();
  const [session, streak, rank] = await Promise.all([auth(), getStreak(userId), getRank(userId)]);
  return (
    <AppShell
      user={{ name: session?.user?.name ?? null, image: session?.user?.image ?? null }}
      streak={streak.current}
      rank={rank}
      signOutAction={async () => {
        "use server";
        await signOut({ redirectTo: "/login" });
      }}
    >
      {children}
    </AppShell>
  );
}
