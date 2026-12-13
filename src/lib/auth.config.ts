import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/types/database";

export const authConfig: NextAuthConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8, // 8 hours
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = Boolean(auth?.user);
      const isDashboardRoute = nextUrl.pathname.startsWith("/dashboard");
      const isAuthRoute =
        nextUrl.pathname === "/login" || nextUrl.pathname === "/register";

      if (isDashboardRoute && !isLoggedIn) {
        return false; // Redirects to pages.signIn (/login)
      }

      if (isAuthRoute && isLoggedIn) {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }

      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.userId && token.role) {
        session.user.id = String(token.userId);
        session.user.role = token.role as UserRole;
      }
      return session;
    },
  },
  providers: [],
};
