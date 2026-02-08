/**
 * Articles CRUD - mirrors Python database.py
 */
import { prisma } from "./db";

export async function getAllArticles(activeOnly = true) {
  return prisma.article.findMany({
    where: activeOnly ? { isActive: 1 } : undefined,
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
}

export async function getArticleById(id: number) {
  return prisma.article.findUnique({ where: { id } });
}

export async function getArticlesByCategory(category: string) {
  return prisma.article.findMany({
    where: { category, isActive: 1 },
    orderBy: { name: "asc" },
  });
}

export async function getArticleCategories(): Promise<string[]> {
  const rows = await prisma.article.findMany({
    where: { isActive: 1, category: { not: null } },
    distinct: ["category"],
    select: { category: true },
    orderBy: { category: "asc" },
  });
  return rows.map((r) => r.category!).filter(Boolean);
}

type ArticleCreateInput = {
  reference?: string;
  name: string;
  description?: string;
  unitPrice?: number;
  category?: string;
  isActive?: number;
  defaultTvaRate?: number;
  unit?: string;
};

export async function createArticle(data: ArticleCreateInput): Promise<number> {
  let reference = data.reference;
  if (!reference) {
    const count = await prisma.article.count();
    reference = `ART-${String(count + 1).padStart(4, "0")}`;
  }
  const a = await prisma.article.create({
    data: {
      reference,
      name: data.name,
      description: data.description ?? null,
      unitPrice: data.unitPrice ?? 0,
      category: data.category ?? null,
      isActive: data.isActive ?? 1,
      defaultTvaRate: data.defaultTvaRate ?? 20,
      unit: data.unit ?? "unite",
    },
  });
  return a.id;
}

export async function updateArticle(
  articleId: number,
  data: Partial<ArticleCreateInput>
): Promise<boolean> {
  await prisma.article.update({
    where: { id: articleId },
    data: {
      reference: data.reference ?? undefined,
      name: data.name ?? undefined,
      description: data.description ?? undefined,
      unitPrice: data.unitPrice ?? undefined,
      category: data.category ?? undefined,
      isActive: data.isActive ?? undefined,
      defaultTvaRate: data.defaultTvaRate ?? undefined,
      unit: data.unit ?? undefined,
    },
  });
  return true;
}

/** Soft delete - set is_active = 0 */
export async function deleteArticle(articleId: number): Promise<boolean> {
  await prisma.article.update({
    where: { id: articleId },
    data: { isActive: 0 },
  });
  return true;
}
