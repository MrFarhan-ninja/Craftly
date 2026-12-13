import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";


const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  // update by Alpha: preserve Neon TLS verification while avoiding pg's deprecated sslmode alias warning.
  const connectionUrl = new URL(url);
  const sslMode = connectionUrl.searchParams.get("sslmode");
  if (
    connectionUrl.hostname.endsWith(".neon.tech") &&
    (sslMode === "prefer" || sslMode === "require" || sslMode === "verify-ca")
  ) {
    connectionUrl.searchParams.set("sslmode", "verify-full");
  }

  // Prisma 7+ uses driver adapters instead of baking the connection into the client.
  const adapter = new PrismaPg({ connectionString: connectionUrl.toString() });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();


if(process.env.NODE_ENV !== "production"){
    globalForPrisma.prisma = prisma;
}
