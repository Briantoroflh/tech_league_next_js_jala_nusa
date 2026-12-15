import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "./db";
import * as schema from "./db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.authUser,
      session: schema.authSession,
      account: schema.authAccount,
      verification: schema.authVerification,
    },
  }),
  user: {
    additionalFields: {
      phoneNumber: {
        type: "string",
        required: false,
        input: true,
        unique: true,
        validator: {
          input: z.string().max(20).optional(),
        },
      },
      address: {
        type: "string",
        required: false,
        input: true,
        returned: false,
      },
      gender: {
        type: "string",
        required: false,
        input: true,
        returned: false,
        validator: {
          input: z.string().max(20).optional(),
        },
      },
      age: {
        type: "number",
        required: false,
        input: true,
        returned: false,
        validator: {
          input: z.number().int().min(0).max(150).optional(),
        },
      },
      nik: {
        type: "string",
        required: false,
        input: true,
        returned: false,
        unique: true,
        validator: {
          input: z.string().regex(/^\d{16}$/).optional(),
        },
      },
      photoUser: {
        type: "string",
        required: false,
        input: true,
        returned: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          const userData = {
            fullName: user.name,
            email: user.email,
            ...(typeof user.phoneNumber === "string"
              ? { phoneNumber: user.phoneNumber }
              : {}),
            ...(typeof user.address === "string"
              ? { address: user.address }
              : {}),
            ...(typeof user.gender === "string"
              ? { gender: user.gender }
              : {}),
            ...(typeof user.age === "number" ? { age: user.age } : {}),
            ...(typeof user.nik === "string" ? { nik: user.nik } : {}),
            ...(typeof user.photoUser === "string"
              ? { photoUser: user.photoUser }
              : {}),
          };

          await db
            .insert(schema.users)
            .values(userData)
            .onConflictDoUpdate({
              target: schema.users.email,
              set: userData,
            });
        },
      },
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  plugins: [nextCookies()],
});

export async function getSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export type Session = typeof auth.$Infer.Session;
