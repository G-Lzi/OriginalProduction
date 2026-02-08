"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatAmount } from "@/lib/utils";

type Article = {
  id: number;
  reference: string | null;
  name: string;
  description: string | null;
  category: string | null;
  unitPrice: number;
};

export function ArticlesTable({
  initialArticles,
  initialCategories,
}: {
  initialArticles: Article[];
  initialCategories: string[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const filtered = useMemo(() => {
    let list = initialArticles;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          (a.reference && a.reference.toLowerCase().includes(q)) ||
          (a.description && a.description.toLowerCase().includes(q)) ||
          (a.category && a.category.toLowerCase().includes(q))
      );
    }
    if (categoryFilter)
      list = list.filter((a) => a.category === categoryFilter);
    return list;
  }, [initialArticles, search, categoryFilter]);

  async function handleDelete(id: number) {
    if (!confirm("Voulez-vous vraiment supprimer cet article ?")) return;
    await fetch(`/api/articles/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="🔍 Rechercher un article..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Toutes les catégories</option>
          {initialCategories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <span className="text-sm text-gray-500">{filtered.length} articles</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Ref</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Nom</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Description</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Catégorie</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Prix HT</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((article) => (
              <tr key={article.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-sm">{article.reference ?? ""}</td>
                <td className="px-4 py-3 font-semibold">{article.name}</td>
                <td className="max-w-[200px] truncate px-4 py-3 text-sm text-gray-600">
                  {article.description?.slice(0, 40)}
                  {(article.description?.length ?? 0) > 40 ? "..." : ""}
                </td>
                <td className="px-4 py-3 text-sm text-orange-600">{article.category ?? ""}</td>
                <td className="px-4 py-3 text-right font-mono text-sm">{formatAmount(article.unitPrice)}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Link href={`/articles/${article.id}`}>
                      <Button variant="ghost" size="icon" title="Modifier">
                        ✏️
                      </Button>
                    </Link>
                    <Button variant="ghost" size="icon" title="Supprimer" onClick={() => handleDelete(article.id)}>
                      🗑️
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
