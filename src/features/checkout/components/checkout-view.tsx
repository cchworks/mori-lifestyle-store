"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useCartStore } from "@/features/cart";
import { t } from "@/lib/i18n";
import { placeOrderAction } from "../actions";
import { useCheckoutQuote } from "../hooks";
import { MAX_CHECKOUT_LINES, MAX_QTY_PER_LINE, NOTE_MAX, placeOrderSchema, type ShippingMethod } from "../schemas";
import type { SavedAddress } from "../types";
import { AddressPicker } from "./address-picker";
import { CheckoutSummary } from "./checkout-summary";
import { CouponField } from "./coupon-field";
import { ShippingMethodPicker } from "./shipping-method-picker";

interface CheckoutViewProps {
  addresses: SavedAddress[];
  contact: { name: string; phone: string };
}

interface ContactFields {
  recipientName: string;
  phone: string;
  storeName: string;
  note: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FREE_SHIPPING_THRESHOLD = 1200;

/**
 * Checkout (client island). The browser contributes only ids, quantities and
 * choices; every amount on screen comes from quote_checkout, and place_order
 * recomputes all of it when the order is created.
 */
export function CheckoutView({ addresses: initialAddresses, contact }: CheckoutViewProps) {
  const formId = useId();
  const router = useRouter();
  const storeItems = useCartStore(useShallow((s) => s.items));
  const hydrated = useCartStore((s) => s.hydrated);

  const items = useMemo(
    () =>
      storeItems
        .filter((i) => UUID_RE.test(i.variantId) && i.quantity > 0)
        .slice(0, MAX_CHECKOUT_LINES)
        .map((i) => ({ variantId: i.variantId, quantity: Math.min(i.quantity, MAX_QTY_PER_LINE) })),
    [storeItems],
  );

  const [method, setMethod] = useState<ShippingMethod>("home_delivery");
  const [addresses, setAddresses] = useState(initialAddresses);
  const [addressId, setAddressId] = useState<string | null>(
    () => initialAddresses.find((a) => a.isDefault)?.id ?? initialAddresses[0]?.id ?? null,
  );
  const [addressError, setAddressError] = useState<string | undefined>();
  const [couponCode, setCouponCode] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [placing, startPlacing] = useTransition();

  const quote = useCheckoutQuote({ items, shippingMethod: method, ...(couponCode ? { couponCode } : {}) }, hydrated);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ContactFields>({
    defaultValues: { recipientName: contact.name, phone: contact.phone, storeName: "", note: "" },
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    setAddressError(undefined);
    const input =
      method === "home_delivery"
        ? { shippingMethod: method, addressId: addressId ?? "", items, couponCode, note: values.note }
        : {
            shippingMethod: method,
            pickup: { recipientName: values.recipientName, phone: values.phone, storeName: values.storeName },
            items,
            couponCode,
            note: values.note,
          };

    const parsed = placeOrderSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const [head, field] = issue.path;
        if (head === "addressId") setAddressError(issue.message);
        else if (head === "pickup" && (field === "recipientName" || field === "phone" || field === "storeName")) setError(field, { message: issue.message });
        else if (head === "note") setError("note", { message: issue.message });
        else setServerError(t.checkout.errors.invalidItems);
      }
      return;
    }

    startPlacing(async () => {
      const result = await placeOrderAction(parsed.data);
      if (!result.ok) {
        const { code, message } = result.error;
        if (code === "ADDRESS_NOT_FOUND") setAddressError(message);
        else setServerError(message);
        if (code === "OUT_OF_STOCK" || code.startsWith("COUPON_")) void quote.refetch();
        if (code === "SESSION_EXPIRED") router.push("/login?next=/checkout");
        return;
      }
      toast({ tone: "success", title: t.payment.placedToast, description: result.data.orderNumber });
      router.push(`/checkout/pay/${result.data.orderNumber}`);
    });
  });

  if (!hydrated || (items.length > 0 && quote.isPending)) return <CheckoutSkeleton />;

  if (items.length === 0) {
    return (
      <EmptyState
        mood="sleepy"
        title={t.checkout.emptyTitle}
        description={t.checkout.emptyBody}
        action={
          <Button asChild>
            <Link href="/products">{t.cart.startShopping}</Link>
          </Button>
        }
      />
    );
  }

  if (!quote.data) {
    return (
      <EmptyState
        mood="confused"
        title={t.checkout.loadErrorTitle}
        description={quote.error?.message ?? t.checkout.loadErrorBody}
        action={
          <Button variant="secondary" onClick={() => void quote.refetch()} loading={quote.isFetching}>
            {t.cart.retry}
          </Button>
        }
      />
    );
  }

  const stale = quote.isPlaceholderData || quote.isFetching;

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
      <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
        {serverError && <FormAlert>{serverError}</FormAlert>}

        <Step n={1} title={t.checkout.steps.shipping}>
          <ShippingMethodPicker value={method} onChange={setMethod} freeShippingThreshold={quote.data.freeShippingThreshold || FREE_SHIPPING_THRESHOLD} />
        </Step>

        <Step n={2} title={t.checkout.steps.recipient}>
          {method === "home_delivery" ? (
            <AddressPicker
              addresses={addresses}
              selectedId={addressId}
              onSelect={(id) => {
                setAddressId(id);
                setAddressError(undefined);
              }}
              onAdded={(address) => {
                setAddresses((list) => [...list.map((a) => (address.isDefault ? { ...a, isDefault: false } : a)), address]);
                setAddressId(address.id);
                setAddressError(undefined);
                toast({ tone: "success", title: t.checkout.addresses.saved });
              }}
              defaultContact={contact}
              error={addressError}
            />
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label={t.address.recipientName} error={errors.recipientName?.message} required>
                  {(field) => <Input autoComplete="name" {...field} {...register("recipientName")} />}
                </FormField>
                <FormField label={t.address.phone} hint={t.address.phoneHint} error={errors.phone?.message} required>
                  {(field) => <Input type="tel" inputMode="tel" autoComplete="tel-national" placeholder="0912-345-678" {...field} {...register("phone")} />}
                </FormField>
              </div>
              <FormField label={t.checkout.pickup.storeName} hint={t.checkout.pickup.storeNameHint} error={errors.storeName?.message} required>
                {(field) => <Input placeholder={t.checkout.pickup.storeNamePlaceholder} maxLength={40} {...field} {...register("storeName")} />}
              </FormField>
            </div>
          )}
        </Step>

        <Step n={3} title={t.checkout.steps.coupon}>
          <CouponField code={couponCode} coupon={quote.data.coupon} checking={stale} onApply={setCouponCode} />
        </Step>

        <Step n={4} title={t.checkout.steps.note}>
          <FormField label={t.checkout.note.label} error={errors.note?.message}>
            {(field) => <Textarea maxLength={NOTE_MAX} placeholder={t.checkout.note.placeholder} {...field} {...register("note")} />}
          </FormField>
        </Step>
      </form>

      <div className="lg:sticky lg:top-24">
        <CheckoutSummary quote={quote.data} stale={stale} placing={placing} formId={formId} />
      </div>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-soft sm:p-6">
      <h2 id={id} className="flex items-center gap-3 font-display text-body-lg font-extrabold">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-body-sm text-sakura-800">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function CheckoutSkeleton() {
  return (
    <div role="status" className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
      <span className="sr-only">{t.common.loading}</span>
      <div className="flex flex-col gap-6">
        <Skeleton className="h-44 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
