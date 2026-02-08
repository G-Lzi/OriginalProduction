import { getArticleCategories } from "@/lib/articles";
import { ArticleForm } from "@/components/articles/ArticleForm";

export default async function NouvelArticlePage() {
  const categories = await getArticleCategories();
  return <ArticleForm article={null} categories={categories} />;
}
