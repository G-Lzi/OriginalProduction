import { notFound } from "next/navigation";
import { DevisFormV2 } from "@/components/devis/DevisFormV2";
import { getDevisById, getDevisLignes } from "@/lib/google-sheets";
import type { DevisAvecLignes, DevisLigne } from "@/types/devis";

export default async function EditDevisPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ref = decodeURIComponent(id);

  let devis;
  try {
    devis = await getDevisById(ref);
  } catch {
    notFound();
  }
  if (!devis) notFound();

  let lignes: DevisLigne[] = [];
  try {
    lignes = await getDevisLignes(ref);
  } catch {
    lignes = [];
  }

  const initialDevis: DevisAvecLignes = { ...devis, lignes };
  return <DevisFormV2 devisReference={ref} initialDevis={initialDevis} />;
}
