import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DevisTableV2 } from "@/components/devis/DevisTableV2";
import { getAllDevis } from "@/lib/google-sheets";
import type { Devis } from "@/types/devis";

export default async function DevisPage() {
  let devis: Devis[] = [];
  try {
    devis = await getAllDevis();
  } catch {
    devis = [];
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Devis</h1>
          <p className="text-sm text-gray-500">Gestion des devis et demandes clients</p>
        </div>
        <div className="flex gap-2">
          <Link href="/devis/nouveau">
            <Button>+ Nouveau devis</Button>
          </Link>
        </div>
      </div>
      <DevisTableV2 initialDevis={devis} />
    </div>
  );
}
