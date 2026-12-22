"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Archive, Eye, MoreHorizontal, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Moko } from "@/components/illustrations/moko";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger, ModalContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FormField, Input, Select } from "@/components/ui/input";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { toast } from "@/components/ui/toast";
import { useCartStore } from "@/features/cart/store";
import { formatMobile } from "@/lib/format";
import { t } from "@/lib/i18n";
import { TAIWAN_CITIES, taiwanAddressSchema, type TaiwanAddress, type TaiwanAddressInput } from "@/lib/taiwan";

/** Reads the resolved token value from CSS so the docs never drift from globals.css. */
export function Swatch({ className, name }: { className: string; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hex, setHex] = useState("");

  useEffect(() => {
    if (!ref.current) return;
    const rgb = getComputedStyle(ref.current).backgroundColor.match(/\d+/g);
    if (!rgb) return;
    const value = `#${rgb
      .slice(0, 3)
      .map((n) => Number(n).toString(16).padStart(2, "0"))
      .join("")}`;
    setHex(value);
  }, []);

  return (
    <div className="flex flex-col gap-1.5">
      <div ref={ref} className={`h-14 rounded-md border border-ink-900/5 ${className}`} />
      <div className="leading-tight">
        <p className="text-caption font-bold">{name}</p>
        <p className="font-mono text-[0.6875rem] text-fg-muted uppercase">{hex || "\u00a0"}</p>
      </div>
    </div>
  );
}

export function ModalDemo() {
  return (
    <div className="flex flex-wrap gap-3">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary">開啟確認視窗</Button>
        </DialogTrigger>
        <ModalContent
          title="要從購物車移除嗎？"
          description="「麻糬兔兔絨毛娃娃」將從購物車移除，之後隨時可以再加入。"
          footer={
            <>
              <DialogClose asChild>
                <Button variant="ghost">先保留</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="danger" onClick={() => toast({ title: "已從購物車移除", tone: "info" })}>
                  確定移除
                </Button>
              </DialogClose>
            </>
          }
        />
      </Dialog>

      <Dialog>
        <DialogTrigger asChild>
          <Button variant="soft">開啟插畫視窗</Button>
        </DialogTrigger>
        <ModalContent
          title="歡迎來到 MORI！"
          description="登入會員即可收藏喜歡的商品，結帳也更快速。"
          illustration={<Moko mood="wave" className="w-24" />}
          footer={
            <DialogClose asChild>
              <Button block>好的</Button>
            </DialogClose>
          }
        >
          <FormField label={t.home.newsletter.emailLabel} hint="我們會寄送登入連結到你的信箱。">
            {(f) => <Input type="email" placeholder={t.home.newsletter.emailPlaceholder} {...f} />}
          </FormField>
        </ModalContent>
      </Dialog>
    </div>
  );
}

/** Row-action menu (admin tables): arrow keys move, Esc closes, focus returns to the trigger. */
export function DropdownMenuDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label="「櫻花晨光馬克杯」的更多操作" variant="secondary">
            <MoreHorizontal aria-hidden />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={() => toast({ title: "商品已設為「上架中」" })}>
            <Eye aria-hidden />
            上架
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => toast({ tone: "info", title: "商品已設為「已封存」" })}>
            <Archive aria-hidden />
            封存
          </DropdownMenuItem>
          <DropdownMenuItem disabled>
            <ShoppingBag aria-hidden />
            在商店查看（停用）
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem tone="danger" onSelect={() => toast({ tone: "error", title: "示範：刪除前會先跳出確認視窗" })}>
            <Trash2 aria-hidden />
            刪除
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <p className="text-body-sm text-fg-muted">選單項目：一般、停用、危險操作（紅字，搭配確認視窗）。</p>
    </div>
  );
}

export function ToastDemo() {
  const setOpen = useCartStore((s) => s.setOpen);
  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="secondary"
        onClick={() =>
          toast({ title: t.cart.addedToast, description: "櫻花晨光馬克杯", action: { label: t.cart.viewCart, onClick: () => setOpen(true) } })
        }
      >
        成功通知
      </Button>
      <Button variant="secondary" onClick={() => toast({ tone: "info", title: t.favorites.savedToast, description: "雲朵日記 A5 筆記本" })}>
        提示通知
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast({ tone: "error", title: "哎呀，操作沒有成功", description: "庫存僅剩 3 件，已自動為你調整購物車數量。" })}
      >
        錯誤通知
      </Button>
    </div>
  );
}

export function LoadingButtonDemo() {
  const [loading, setLoading] = useState(false);
  return (
    <Button
      loading={loading}
      onClick={() => {
        setLoading(true);
        setTimeout(() => setLoading(false), 1800);
      }}
    >
      <ShoppingBag /> 點我看載入狀態
    </Button>
  );
}

export function StepperDemo() {
  const [qty, setQty] = useState(2);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <QuantityStepper value={qty} onChange={setQty} max={5} itemName="示範商品" />
      <QuantityStepper value={qty} onChange={setQty} max={5} size="sm" itemName="示範商品（小）" />
    </div>
  );
}

export function CartDrawerDemo() {
  const setOpen = useCartStore((s) => s.setOpen);
  return (
    <Button variant="secondary" onClick={() => setOpen(true)}>
      <ShoppingBag /> 開啟購物車
    </Button>
  );
}

/**
 * 台灣收件資訊欄位示範（欄位與驗證規則供 Phase 6 結帳、Phase 7 地址簿共用）。
 * 這裡只展示欄位與驗證，不會儲存資料。
 */
export function TaiwanAddressDemo() {
  const a = t.address;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TaiwanAddressInput, unknown, TaiwanAddress>({
    resolver: zodResolver(taiwanAddressSchema),
    defaultValues: { recipientName: "", phone: "", postalCode: "", district: "", addressLine: "" },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit((data) =>
        toast({
          title: "收件資訊格式正確",
          description: `${data.recipientName}｜${formatMobile(data.phone)}｜${data.postalCode} ${data.city}${data.district}${data.addressLine}`,
        }),
      )}
      className="grid gap-5 rounded-xl bg-surface p-6 shadow-soft sm:grid-cols-6"
    >
      <FormField label={a.recipientName} required error={errors.recipientName?.message} className="sm:col-span-3">
        {(f) => <Input autoComplete="name" placeholder="王小美" {...f} {...register("recipientName")} />}
      </FormField>
      <FormField label={a.phone} required hint={a.phoneHint} error={errors.phone?.message} className="sm:col-span-3">
        {(f) => <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="0912-345-678" {...f} {...register("phone")} />}
      </FormField>
      <FormField label={a.postalCode} required error={errors.postalCode?.message} className="sm:col-span-2">
        {(f) => <Input inputMode="numeric" autoComplete="postal-code" placeholder="106" maxLength={5} {...f} {...register("postalCode")} />}
      </FormField>
      <FormField label={a.city} required error={errors.city?.message} className="sm:col-span-2">
        {(f) => (
          <Select defaultValue="" autoComplete="address-level1" {...f} {...register("city")}>
            <option value="" disabled>
              {a.cityPlaceholder}
            </option>
            {TAIWAN_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField label={a.district} required error={errors.district?.message} className="sm:col-span-2">
        {(f) => <Input autoComplete="address-level2" placeholder="大安區" {...f} {...register("district")} />}
      </FormField>
      <FormField label={a.addressLine} required error={errors.addressLine?.message} className="sm:col-span-6">
        {(f) => <Input autoComplete="street-address" placeholder={a.addressLinePlaceholder} {...f} {...register("addressLine")} />}
      </FormField>
      <div className="sm:col-span-6">
        <Button type="submit" variant="secondary">
          檢查格式
        </Button>
      </div>
    </form>
  );
}
