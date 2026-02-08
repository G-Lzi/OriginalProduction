"use client";

import { useState, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export type Client = {
  id: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  companyName?: string | null;
  addressLine1?: string | null;
  postalCode?: string | null;
  city?: string | null;
};

type ClientSelectorProps = {
  selectedClient: Client | null;
  onSelect: (client: Client | null) => void;
  initialClientId?: number | null;
  initialClientName?: string;
};

export function ClientSelector({
  selectedClient,
  onSelect,
  initialClientId,
  initialClientName,
}: ClientSelectorProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadClients = useCallback(async () => {
    const res = await fetch("/api/clients");
    if (res.ok) {
      const data = await res.json();
      setClients(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  useEffect(() => {
    if (initialClientId && clients.length) {
      const c = clients.find((x) => x.id === initialClientId);
      if (c) onSelect(c);
    } else if (initialClientName && !selectedClient) {
      setSearch(initialClientName);
    }
  }, [initialClientId, initialClientName, clients]);

  const filtered = search.trim()
    ? clients.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          (c.companyName && c.companyName.toLowerCase().includes(search.toLowerCase())) ||
          (c.email && c.email.toLowerCase().includes(search.toLowerCase()))
      )
    : clients;

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            placeholder="Rechercher ou sélectionner un client..."
            value={selectedClient ? selectedClient.name : search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (selectedClient) onSelect(null);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
          />
          {open && (
            <>
              <div className="absolute inset-0 z-10" onClick={() => setOpen(false)} />
              <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                {filtered.slice(0, 15).map((c) => (
                  <li
                    key={c.id}
                    className="cursor-pointer px-3 py-2 text-sm hover:bg-orange-50"
                    onClick={() => {
                      onSelect(c);
                      setOpen(false);
                    }}
                  >
                    {c.name}
                    {c.companyName ? ` (${c.companyName})` : ""}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <Button type="button" variant="outline" size="icon" title="Nouveau client" onClick={() => setOpen(false)}>
          +
        </Button>
      </div>
      {selectedClient && (
        <div className="rounded-lg border border-gray-100 bg-gray-50 p-3 text-sm text-gray-600">
          <p><strong>Email:</strong> {selectedClient.email ?? "-"}</p>
          <p><strong>Téléphone:</strong> {selectedClient.phone ?? "-"}</p>
          <p><strong>Adresse:</strong> {[selectedClient.addressLine1 || selectedClient.address, [selectedClient.postalCode, selectedClient.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") || "-"}</p>
          <Button type="button" variant="ghost" size="sm" onClick={() => onSelect(null)}>Changer</Button>
        </div>
      )}
    </div>
  );
}
