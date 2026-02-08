"use client";

import { Button } from "@/components/ui/button";

type ContactInconnuBannerProps = {
  email: string;
  onCreateContact: () => void;
  onLink?: () => void;
};

export function ContactInconnuBanner({ email, onCreateContact, onLink }: ContactInconnuBannerProps) {
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
      <div className="flex items-start gap-3">
        <span className="text-xl">&#9888;</span>
        <div className="flex-1">
          <p className="font-semibold text-amber-900">Contact inconnu</p>
          <p className="text-sm text-amber-700">
            L&apos;email <strong>{email}</strong> ne correspond à aucun contact enregistré.
          </p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" onClick={onCreateContact}>
              Créer le contact
            </Button>
            {onLink && (
              <Button size="sm" variant="outline" onClick={onLink}>
                Lier à un contact existant
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => window.open("/clients", "_blank")}>
              Gérer les contacts
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
