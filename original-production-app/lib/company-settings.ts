/**
 * Company settings - mirrors Python database.py
 */
import { prisma } from "./db";

export async function getCompanySetting(key: string, defaultVal = ""): Promise<string> {
  const row = await prisma.companySetting.findUnique({
    where: { key },
  });
  return row?.value ?? defaultVal;
}

export async function setCompanySetting(key: string, value: string): Promise<boolean> {
  await prisma.companySetting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
  return true;
}

export async function getAllCompanySettings(): Promise<Record<string, string>> {
  const rows = await prisma.companySetting.findMany();
  return Object.fromEntries(rows.map((r) => [r.key, r.value ?? ""]));
}
