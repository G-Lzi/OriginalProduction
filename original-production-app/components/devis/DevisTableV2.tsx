"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatAmountShort } from "@/lib/utils";
import type { Devis } from "@/types/devis";

const statusOptions = ["Tous les statuts", "Brouillon", "Envoyé", "Validé", "Refusé"];
const statusMap: Record<string, string> = {
  brouillon: "Brouillon",
  envoye: "Envoyé",
  valide: "Validé",
  refuse: "Refusé",
};

export function DevisTableV2({ initialDevis }: { initialDevis: Devis[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(0);

  const filtered = useMemo(() => {
    let list = initialDevis;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (d) =>
          d.reference.toLowerCase().includes(q) ||
          d.contact_id.toLowerCase().includes(q) ||
          d.contact_nom.toLowerCase().includes(q) ||
          d.contact_email.toLowerCase().includes(q) ||
          d.notes.toLowerCase().includes(q)
      );
    }
    if (statusFilter > 0) {
      const statusKey = ["", "brouillon", "envoye", "valide", "refuse"][statusFilter];
      list = list.filter((d) => d.statut === statusKey);
    }
    return list;
  }, [initialDevis, search, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Rechercher par référence, contact..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(Number(e.target.value))}
          className="h-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
        >
          {statusOptions.map((opt, i) => (
            <option key={i} value={i}>
              {opt}
            </option>
          ))}
        </select>
        <span className="text-sm text-gray-500">{filtered.length} devis</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Référence</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Contact</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Catégorie</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Date</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Montant TTC</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Statut</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Source</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((devis) => (
              <tr key={devis.reference} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-sm">{devis.reference}</td>
                <td className="px-4 py-3 text-sm">
                  <div>
                    {devis.contact_nom || devis.contact_id || "-"}
                    {devis.contact_inconnu && (
                      <span className="ml-1 text-amber-500" title="Contact inconnu">&#9888;</span>
                    )}
                  </div>
                  {devis.contact_email && (
                    <div className="text-xs text-gray-400">{devis.contact_email}</div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={devis.categorie_client === "Agence" ? "info" : "default"}>
                    {devis.categorie_client}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">{devis.date_creation}</td>
                <td className="px-4 py-3 text-right font-mono text-sm">
                  {formatAmountShort(devis.total_ttc)}
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant={
                      devis.statut === "valide"
                        ? "success"
                        : devis.statut === "refuse"
                          ? "danger"
                          : devis.statut === "envoye"
                            ? "warning"
                            : "default"
                    }
                  >
                    {statusMap[devis.statut] ?? devis.statut}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-sm">
                  {devis.source === "email_ai" && (
                    <Badge variant="info">AI</Badge>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/devis/${encodeURIComponent(devis.reference)}`}>
                    <Button variant="ghost" size="icon" title="Modifier">
                      &#9998;
                    </Button>
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                  Aucun devis trouvé
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
