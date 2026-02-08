export type Finition = {
  finition_id: string; // FIN-001
  nom: string;
  type: string;
  categorie: string;
  prix_public: number;
  prix_agence: number;
  mode_calcul: "m2" | "perimetre" | "unitaire";
  is_active: boolean;
};
