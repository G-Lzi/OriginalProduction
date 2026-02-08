"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatAmountShort } from "@/lib/utils";

type Order = {
  id: number;
  reference: string;
  clientName: string;
  clientEmail?: string | null;
  description?: string | null;
  totalTtc?: number | null;
  totalHt?: number | null;
  totalAmount?: number | null;
  devisStatus?: string | null;
};

const statusOptions = ["Tous les statuts", "Brouillon", "Envoyé", "Validé", "Refusé"];
const statusMap: Record<string, string> = {
  brouillon: "● Brouillon",
  envoye: "● Envoyé",
  valide: "● Validé",
  refuse: "● Refusé",
};

export function DevisTable({ initialOrders }: { initialOrders: Order[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(0);

  const filtered = useMemo(() => {
    let list = initialOrders;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (o) =>
          o.reference.toLowerCase().includes(q) ||
          o.clientName.toLowerCase().includes(q) ||
          (o.clientEmail && o.clientEmail.toLowerCase().includes(q)) ||
          (o.description && o.description.toLowerCase().includes(q))
      );
    }
    if (statusFilter > 0) {
      const statusKey = ["", "brouillon", "envoye", "valide", "refuse"][statusFilter];
      list = list.filter((o) => (o.devisStatus ?? "brouillon") === statusKey);
    }
    return list;
  }, [initialOrders, search, statusFilter]);

  async function handleDelete(id: number) {
    if (!confirm("Voulez-vous vraiment supprimer ce devis ?")) return;
    await fetch(`/api/orders/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="🔍 Rechercher par client, référence..."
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
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Client</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Email</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Description</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Montant</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Statut</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((order) => {
              const status = order.devisStatus ?? "brouillon";
              const amount = order.totalTtc ?? order.totalHt ?? order.totalAmount ?? 0;
              const desc = order.description?.slice(0, 50) ?? "";
              return (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-sm">{order.reference}</td>
                  <td className="px-4 py-3 font-medium">{order.clientName}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{order.clientEmail ?? ""}</td>
                  <td className="px-4 py-3 text-sm">{desc}{desc.length >= 50 ? "..." : ""}</td>
                  <td className="px-4 py-3 text-right font-mono text-sm">{formatAmountShort(amount)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={status === "valide" ? "success" : status === "refuse" ? "danger" : status === "envoye" ? "warning" : "default"}>
                      {statusMap[status] ?? status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Link href={`/devis/${order.id}`}>
                        <Button variant="ghost" size="icon" title="Modifier">
                          ✏️
                        </Button>
                      </Link>
                      <Button variant="ghost" size="icon" title="Supprimer" onClick={() => handleDelete(order.id)}>
                        🗑️
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
