import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

export function middleware(request: NextRequest) {
  return (auth as unknown as (req: NextRequest) => Response | Promise<Response>)(
    request
  );
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register"],
};
