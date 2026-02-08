"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ContactAvecEntreprise } from "@/types/contacts";

type ContactSelectorProps = {
  selectedContact: ContactAvecEntreprise | null;
  onSelect: (contact: ContactAvecEntreprise | null) => void;
  onCreateNew: () => void;
  initialContactId?: string | null;
};

export function ContactSelector({
  selectedContact,
  onSelect,
  onCreateNew,
  initialContactId,
}: ContactSelectorProps) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<ContactAvecEntreprise[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/gs/contacts/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  // Load initial contact
  useEffect(() => {
    if (initialContactId && !selectedContact) {
      doSearch(initialContactId);
    }
  }, [initialContactId]);

  function handleInputChange(value: string) {
    setSearch(value);
    if (selectedContact) onSelect(null);
    setOpen(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(value), 300);
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            placeholder="Rechercher un contact (nom, email, entreprise)..."
            value={selectedContact ? `${selectedContact.prenom} ${selectedContact.nom}` : search}
            onChange={(e) => handleInputChange(e.target.value)}
            onFocus={() => {
              if (!selectedContact) setOpen(true);
            }}
          />
          {open && !selectedContact && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
              <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                {loading && (
                  <li className="px-3 py-2 text-sm text-gray-400">Recherche...</li>
                )}
                {!loading && results.length === 0 && search.trim() && (
                  <li className="px-3 py-2 text-sm text-gray-400">Aucun contact trouvé</li>
                )}
                {results.map((c) => (
                  <li
                    key={c.contact_id}
                    className="cursor-pointer px-3 py-2 text-sm hover:bg-blue-50"
                    onClick={() => {
                      onSelect(c);
                      setOpen(false);
                      setSearch("");
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span>
                        <strong>{c.prenom} {c.nom}</strong>
                        {c.entreprise ? ` — ${c.entreprise.raison_sociale}` : ""}
                      </span>
                      <Badge variant={c.categorieClient === "Agence" ? "info" : "default"}>
                        {c.categorieClient}
                      </Badge>
                    </div>
                    {c.email && (
                      <div className="text-xs text-gray-400">{c.email}</div>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          title="Nouveau contact"
          onClick={onCreateNew}
        >
          +
        </Button>
      </div>

      {selectedContact && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-blue-900">
                {selectedContact.prenom} {selectedContact.nom}
                {selectedContact.entreprise && (
                  <span className="ml-2 font-normal text-blue-700">
                    — {selectedContact.entreprise.raison_sociale}
                  </span>
                )}
              </p>
              <p className="text-blue-700">
                <strong>Email:</strong> {selectedContact.email || "-"}
                {" | "}
                <strong>Tél:</strong> {selectedContact.telephone || "-"}
              </p>
              {selectedContact.poste && (
                <p className="text-blue-600">Poste: {selectedContact.poste}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={selectedContact.categorieClient === "Agence" ? "info" : "default"}>
                {selectedContact.categorieClient}
              </Badge>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  onSelect(null);
                  setSearch("");
                }}
              >
                Changer
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
