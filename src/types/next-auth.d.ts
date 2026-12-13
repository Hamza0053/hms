import type { UserRole } from "@/types/database";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      email?: string | null;
      name?: string | null;
      image?: string | null;
    };
  }

  interface User {
    id: string;
    role: UserRole;
    email?: string | null;
    name?: string | null;
  }
}
