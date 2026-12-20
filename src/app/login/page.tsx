import { redirect } from "next/navigation";
import { auth, devLoginEnabled, signIn } from "@/auth";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const session = await auth();
  if (session?.user?.id) redirect("/");
  const githubConfigured = Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-md bg-primary font-mono text-sm font-bold text-primary-foreground">E</span>
          <span className="text-lg font-semibold tracking-tight">EngineerOS</span>
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Know what to learn every morning.</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          A 52-week engineering curriculum, a daily drill, spaced repetition and career tracking. Your data is private to your account.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <form
            action={async () => {
              "use server";
              await signIn("github", { redirectTo: "/" });
            }}
          >
            <Button type="submit" size="lg" className="w-full" disabled={!githubConfigured}>
              <GitHubMark /> Continue with GitHub
            </Button>
          </form>
          {!githubConfigured && <p className="text-xs text-muted-foreground">GitHub sign-in is not configured yet (AUTH_GITHUB_ID / AUTH_GITHUB_SECRET).</p>}
          {devLoginEnabled && (
            <form
              action={async () => {
                "use server";
                await signIn("dev", { redirectTo: "/" });
              }}
            >
              <Button type="submit" variant="outline" size="lg" className="w-full">
                Dev login (local only)
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="size-4 fill-current">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
