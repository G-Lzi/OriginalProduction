"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatAmountShort } from "@/lib/utils";

type Order = {
  id: number;
  reference: string;
  clientName: string;
  clientEmail?: string | null;
  totalTtc?: number | null;
  totalHt?: number | null;
  totalAmount?: number | null;
  devisStatus?: string | null;
};

const statusMap: Record<string, { label: string; variant: "default" | "success" | "warning" | "danger" }> = {
  brouillon: { label: "● Brouillon", variant: "default" },
  envoye: { label: "● Envoyé", variant: "warning" },
  valide: { label: "● Prêt", variant: "success" },
  refuse: { label: "● Refusé", variant: "danger" },
};

export function DevisRow({ order }: { order: Order }) {
  const status = order.devisStatus ?? "brouillon";
  const def = statusMap[status] ?? statusMap.brouillon;
  const amount = order.totalTtc ?? order.totalHt ?? order.totalAmount ?? 0;
  return (
    <div className="flex items-center gap-4 border-b border-gray-100 py-3 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-gray-900">{order.clientName}</p>
        {order.clientEmail && <p className="text-xs text-gray-500">{order.clientEmail}</p>}
      </div>
      <span className="font-mono text-sm text-gray-600">{order.reference}</span>
      <span className="font-mono text-sm font-semibold">{formatAmountShort(amount)}</span>
      <Badge variant={def.variant}>{def.label}</Badge>
      <Link href={`/devis/${order.id}`}>
        <Button variant="secondary" size="sm">
          Modifier
        </Button>
      </Link>
    </div>
  );
}
