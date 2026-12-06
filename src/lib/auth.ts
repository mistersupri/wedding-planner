import "server-only";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import argon2 from "argon2";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hit, reset } from "@/lib/rate-limit";

class RateLimited extends CredentialsSignin {
  code = "rate_limited";
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

// A real hash of a random string, used so unknown emails cost the same time
// as known ones and the response does not reveal which emails exist.
let dummyHash: Promise<string> | null = null;
function getDummyHash() {
  dummyHash ??= argon2.hash(crypto.randomUUID(), { type: argon2.argon2id });
  return dummyHash;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        const limit = hit(`login:${email}`, 8, 15 * 60 * 1000);
        if (!limit.allowed) throw new RateLimited();

        const user = await prisma.user.findUnique({ where: { email } });
        const ok = await argon2.verify(user?.passwordHash ?? (await getDummyHash()), password);
        if (!user || !ok) return null;

        reset(`login:${email}`);
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.uid) session.user.id = token.uid as string;
      return session;
    },
  },
});

export function hashPassword(password: string) {
  return argon2.hash(password, { type: argon2.argon2id });
}
