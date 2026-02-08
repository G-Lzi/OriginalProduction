import { notFound } from "next/navigation";
import { getArticleById } from "@/lib/articles";
import { getArticleCategories } from "@/lib/articles";
import { ArticleForm } from "@/components/articles/ArticleForm";

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (Number.isNaN(id)) notFound();
  const [article, categories] = await Promise.all([getArticleById(id), getArticleCategories()]);
  if (!article) notFound();
  return (
    <ArticleForm
      article={{
        id: article.id,
        reference: article.reference,
        name: article.name,
        description: article.description,
        unitPrice: article.unitPrice,
        category: article.category,
      }}
      categories={categories}
    />
  );
}
