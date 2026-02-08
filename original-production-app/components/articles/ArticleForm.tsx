"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Article = {
  id: number;
  reference: string | null;
  name: string;
  description: string | null;
  unitPrice: number;
  category: string | null;
} | null;

export function ArticleForm({
  article,
  categories,
}: {
  article: Article;
  categories: string[];
}) {
  const router = useRouter();
  const isEdit = !!article;
  const [name, setName] = useState(article?.name ?? "");
  const [description, setDescription] = useState(article?.description ?? "");
  const [unitPrice, setUnitPrice] = useState(article?.unitPrice ?? 0);
  const [category, setCategory] = useState(article?.category ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      alert("Le nom de l'article est requis.");
      return;
    }
    setSaving(true);
    try {
      const payload = { name: name.trim(), description: description.trim(), unitPrice, category: category.trim() || undefined };
      if (isEdit && article) {
        await fetch(`/api/articles/${article.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/articles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      router.push("/articles");
      router.refresh();
    } catch {
      alert("Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/articles">
          <Button variant="ghost">← Retour</Button>
        </Link>
        <h1 className="text-xl font-bold">{isEdit ? "Modifier l'article" : "Nouvel article"}</h1>
      </div>
      <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="space-y-4">
          <div>
            <Label htmlFor="name">Nom *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nom de l'article"
              required
            />
          </div>
          <div>
            <Label htmlFor="category">Catégorie</Label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">--</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              <option value="__other__">Autre</option>
            </select>
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description détaillée..."
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <Label htmlFor="unitPrice">Prix unitaire (€ HT)</Label>
            <Input
              id="unitPrice"
              type="number"
              min={0}
              step={0.01}
              value={unitPrice}
              onChange={(e) => setUnitPrice(Number(e.target.value) || 0)}
            />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Link href="/articles">
            <Button type="button" variant="secondary">Annuler</Button>
          </Link>
          <Button type="submit" disabled={saving}>
            {saving ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      </form>
    </div>
  );
}
