import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __factoriPrisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__factoriPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__factoriPrisma = prisma;
}
