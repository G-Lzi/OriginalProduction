import Link from "next/link";
import { getAllOrders } from "@/lib/orders";
import { Button } from "@/components/ui/button";
import { formatAmountShort } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { DevisTable } from "@/components/devis/DevisTable";

export default async function DevisPage() {
  const orders = await getAllOrders();
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Devis</h1>
          <p className="text-sm text-gray-500">Gestion des devis et demandes clients</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary">📥 Exporter</Button>
          <Link href="/devis/nouveau">
            <Button>➕ Nouveau devis</Button>
          </Link>
        </div>
      </div>
      <DevisTable initialOrders={orders} />
    </div>
  );
}
