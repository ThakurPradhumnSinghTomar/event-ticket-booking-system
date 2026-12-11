import prisma from "../lib/prisma";

export async function resetDatabase(): Promise<void> {
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
  SELECT tablename::text AS tablename
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename <> '_prisma_migrations'
`;

  for (const { tablename } of tables) {
    const escapedTableName = `"${tablename.replace(/"/g, '""')}"`;

    await prisma.$executeRawUnsafe(
      `TRUNCATE TABLE public.${escapedTableName} RESTART IDENTITY CASCADE`
    );
  }
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
