import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import { upsertUser } from "@/lib/users";

// Local-only login so the app can be run and tested without an OAuth app.
// Never enabled in production builds.
export const devLoginEnabled =
  process.env.NODE_ENV !== "production" && process.env.DEV_LOGIN === "true";

const providers: NextAuthConfig["providers"] = [GitHub];
if (devLoginEnabled) {
  providers.push(
    Credentials({
      id: "dev",
      name: "Dev login",
      credentials: {},
      authorize: async () => ({ id: "dev-user", name: "Local Dev", email: "dev@localhost" }),
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, account, user, profile }) {
      if (account) {
        const providerAccountId =
          account.provider === "github" ? String(profile?.id ?? account.providerAccountId) : String(user.id);
        token.uid = await upsertUser({
          provider: account.provider,
          providerAccountId,
          name: user.name ?? null,
          email: user.email ?? null,
          image: user.image ?? null,
        });
      }
      return token;
    },
    async session({ session, token }) {
      if (token.uid) session.user.id = token.uid as string;
      return session;
    },
  },
});
