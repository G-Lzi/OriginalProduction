import Link from "next/link";
import { getAllArticles, getArticleCategories } from "@/lib/articles";
import { ArticlesTable } from "@/components/articles/ArticlesTable";
import { Button } from "@/components/ui/button";

export default async function ArticlesPage() {
  const [articles, categories] = await Promise.all([getAllArticles(), getArticleCategories()]);
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Articles</h1>
          <p className="text-sm text-gray-500">Catalogue des produits et services</p>
        </div>
        <Link href="/articles/nouveau">
          <Button>➕ Nouvel article</Button>
        </Link>
      </div>
      <ArticlesTable initialArticles={articles} initialCategories={categories} />
    </div>
  );
}
