import NextAuth from "next-auth";
import { cache } from "react";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { passwordChangedSince, signInBlocked } from "@/lib/people";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import {
  createAdminLoginLog,
  extractAdminLoginContext,
  isAdminRole,
} from "@/lib/admin-login-log";

const ROLE_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

const nextAuth = NextAuth({
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
          include: { center: true },
        });

        // R2-5a: a deactivated account cannot sign in (its record and history stay).
        if (!user || signInBlocked(user)) {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password as string,
          user.password
        );

        const context = extractAdminLoginContext(request);

        if (!isPasswordValid) {
          if (isAdminRole(user.role as Role)) {
            await createAdminLoginLog({
              userId: user.id,
              userName: user.name,
              email: user.email,
              role: user.role as Role,
              centreId: user.centerId,
              success: false,
              failureReason: "INVALID_PASSWORD",
              context,
            });
          }
          return null;
        }

        if (isAdminRole(user.role as Role)) {
          await createAdminLoginLog({
            userId: user.id,
            userName: user.name,
            email: user.email,
            role: user.role as Role,
            centreId: user.centerId,
            success: true,
            context,
          });
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          centerId: user.centerId,
          centerName: user.center.name,
          themePreference: user.themePreference,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.role = user.role;
        token.centerId = user.centerId;
        token.centerName = user.centerName;
        token.themePreference = user.themePreference;
        token.refreshedAt = Date.now();
        token.signedInAt = Date.now();
        return token;
      }

      // Client-side useSession().update({ user: { themePreference } }) after a theme change.
      const requestedTheme = session?.user?.themePreference;
      if (trigger === "update" && ["LIGHT", "GRAY", "DARK"].includes(requestedTheme)) {
        token.themePreference = requestedTheme;
      }

      // Re-sync role/centre from the DB at most every 5 minutes so demotions,
      // centre moves and deletions take effect without waiting for token expiry.
      const refreshedAt = typeof token.refreshedAt === "number" ? token.refreshedAt : 0;
      if (token.sub && Date.now() - refreshedAt > ROLE_REFRESH_INTERVAL_MS) {
        const current = await prisma.user.findUnique({
          where: { id: token.sub },
          select: { role: true, centerId: true, deactivatedAt: true, passwordChangedAt: true, center: { select: { name: true } } },
        });
        if (!current || signInBlocked(current)) {
          return null; // user deleted or deactivated (R2-5a): invalidate the session within 5 minutes
        }
        if (passwordChangedSince(current, token.signedInAt)) {
          return null; // OPS-11: password set from a link after this sign-in: end the session
        }
        token.role = current.role;
        token.centerId = current.centerId;
        token.centerName = current.center.name;
        token.refreshedAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!;
        session.user.role = token.role as string;
        session.user.centerId = token.centerId as string;
        session.user.centerName = token.centerName as string;
        session.user.themePreference = token.themePreference as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
});

export const { handlers, signIn, signOut } = nextAuth;
/** The session, decoded once per server render (layout, shell and page all ask; P-L4). A pass-through in route handlers. */
export const auth = cache(nextAuth.auth);
