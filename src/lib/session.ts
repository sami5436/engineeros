import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/auth";
import { ensureProvisioned } from "@/lib/users";

// Every data access goes through this: it returns the signed-in user's id or redirects.
export const requireUserId = cache(async (): Promise<string> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) redirect("/login");
  await ensureProvisioned(id);
  return id;
});
