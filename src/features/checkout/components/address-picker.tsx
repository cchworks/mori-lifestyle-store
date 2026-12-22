"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMobile } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { MAX_ADDRESSES } from "../schemas";
import type { SavedAddress } from "../types";
import { AddressForm } from "./address-form";

interface AddressPickerProps {
  addresses: SavedAddress[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdded: (address: SavedAddress) => void;
  defaultContact: { name: string; phone: string };
  error?: string;
}

export function AddressPicker({ addresses, selectedId, onSelect, onAdded, defaultContact, error }: AddressPickerProps) {
  const [adding, setAdding] = useState(addresses.length === 0);
  const canAdd = addresses.length < MAX_ADDRESSES;

  return (
    <div className="flex flex-col gap-4">
      {addresses.length > 0 && (
        <fieldset className="flex flex-col gap-3" aria-describedby={error ? "address-error" : undefined}>
          <legend className="mb-1 font-display text-body-sm font-bold text-fg-strong">{t.checkout.addresses.savedTitle}</legend>
          {addresses.map((a) => {
            const checked = a.id === selectedId;
            return (
              <label
                key={a.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border-2 bg-surface p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
                  checked ? "border-primary bg-primary-soft" : "border-line hover:border-ink-400",
                )}
              >
                <input type="radio" name="addressId" value={a.id} checked={checked} onChange={() => onSelect(a.id)} className="mt-1 size-5 shrink-0 accent-primary" />
                <span className="flex min-w-0 flex-col gap-0.5 text-body-sm">
                  <span className="flex flex-wrap items-center gap-2 font-bold text-fg-strong">
                    {a.recipientName}
                    <span className="font-normal text-fg-muted tabular-nums">{formatMobile(a.phone)}</span>
                    {a.isDefault && (
                      <Badge tone="matcha" size="sm">
                        {t.checkout.addresses.default}
                      </Badge>
                    )}
                  </span>
                  <span className="text-fg-muted">
                    {a.postalCode} {a.city}
                    {a.district}
                    {a.addressLine}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>
      )}

      {addresses.length === 0 && !adding && <p className="text-body-sm text-fg-muted">{t.checkout.addresses.none}</p>}

      {error && (
        <p id="address-error" role="alert" className="text-body-sm font-semibold text-danger">
          {error}
        </p>
      )}

      {adding ? (
        <AddressForm
          defaultContact={defaultContact}
          isFirst={addresses.length === 0}
          onSaved={(address) => {
            onAdded(address);
            setAdding(false);
          }}
          onCancel={addresses.length > 0 ? () => setAdding(false) : undefined}
        />
      ) : canAdd ? (
        <Button type="button" variant="secondary" size="sm" className="self-start" onClick={() => setAdding(true)}>
          <Plus aria-hidden />
          {t.checkout.addresses.add}
        </Button>
      ) : (
        <p className="text-body-sm text-fg-muted">{t.checkout.addresses.limit(MAX_ADDRESSES)}</p>
      )}
    </div>
  );
}
