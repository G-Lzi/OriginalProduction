/**
 * Client CRUD - mirrors Python database.py
 */
import { prisma } from "./db";

export async function getAllClients() {
  return prisma.client.findMany({ orderBy: { name: "asc" } });
}

export async function getClientById(id: number) {
  return prisma.client.findUnique({ where: { id } });
}

export async function getClientByName(name: string) {
  return prisma.client.findFirst({ where: { name } });
}

export async function searchClients(query: string, limit = 10) {
  if (!query.trim()) return getAllClients();
  const pattern = `%${query}%`;
  return prisma.client.findMany({
    where: {
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { companyName: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
      ],
    },
    orderBy: { name: "asc" },
    take: limit,
  });
}

type ClientCreateInput = {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  companyName?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  siret?: string;
  tvaNumber?: string;
  notes?: string;
};

export async function createClient(data: ClientCreateInput): Promise<number> {
  const c = await prisma.client.create({
    data: {
      name: data.name,
      email: data.email ?? null,
      phone: data.phone ?? null,
      address: data.address ?? null,
      companyName: data.companyName ?? null,
      addressLine1: data.addressLine1 ?? null,
      addressLine2: data.addressLine2 ?? null,
      city: data.city ?? null,
      postalCode: data.postalCode ?? null,
      country: data.country ?? "France",
      siret: data.siret ?? null,
      tvaNumber: data.tvaNumber ?? null,
      notes: data.notes ?? null,
    },
  });
  return c.id;
}

export async function createClientFull(data: ClientCreateInput): Promise<number> {
  return createClient(data);
}

export async function updateClient(
  clientId: number,
  data: Partial<ClientCreateInput>
): Promise<boolean> {
  await prisma.client.update({
    where: { id: clientId },
    data: {
      name: data.name ?? undefined,
      email: data.email ?? undefined,
      phone: data.phone ?? undefined,
      address: data.address ?? undefined,
      companyName: data.companyName ?? undefined,
      addressLine1: data.addressLine1 ?? undefined,
      addressLine2: data.addressLine2 ?? undefined,
      city: data.city ?? undefined,
      postalCode: data.postalCode ?? undefined,
      country: data.country ?? undefined,
      siret: data.siret ?? undefined,
      tvaNumber: data.tvaNumber ?? undefined,
      notes: data.notes ?? undefined,
    },
  });
  return true;
}
