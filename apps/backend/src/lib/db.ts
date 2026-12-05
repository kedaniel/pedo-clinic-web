import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";
import { config } from "./config.ts";

// One client per process. The session time zone is pinned to UTC: timestamptz values are written in UTC.
let client: PrismaClient | undefined;

export function db(): PrismaClient {
  client ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: config().databaseUrl, options: "-c timezone=UTC" }),
  });
  return client;
}

export async function disconnectDb(): Promise<void> {
  await client?.$disconnect();
  client = undefined;
}
