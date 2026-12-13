import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "@/lib/auth.config";
import { query } from "@/lib/db";
import type { UserRow } from "@/types/database";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.trim().toLowerCase();
        const result = await query<UserRow>(
          `SELECT id, email, password_hash, full_name, role, is_active
           FROM users
           WHERE LOWER(email) = $1
           LIMIT 1`,
          [email]
        );

        const user = result.rows[0];
        if (!user || !user.is_active) {
          return null;
        }

        const isValid = await bcrypt.compare(
          parsed.data.password,
          user.password_hash
        );
        if (!isValid) {
          return null;
        }

        return {
          id: String(user.id),
          email: user.email,
          name: user.full_name,
          role: user.role,
        };
      },
    }),
  ],
});
