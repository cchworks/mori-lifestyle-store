"use client";

import { Eye, EyeOff, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Moko } from "@/components/illustrations/moko";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog, DialogClose, ModalContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { t } from "@/lib/i18n";
import { deleteCouponAction, setCouponActiveAction } from "../actions";
import type { AdminCoupon } from "../types";
import { CouponDialogContent } from "./coupon-dialog";

const c = t.admin.coupons;

/** Header button: opens the create form. */
export function NewCouponButton() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        {c.new}
      </Button>
      {open && <CouponDialogContent coupon={null} onDone={() => setOpen(false)} />}
    </Dialog>
  );
}

/** Edit / switch on-off / delete (never-used only). Every change is re-checked on the server. */
export function CouponRowActions({ coupon }: { coupon: AdminCoupon }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (task: () => Promise<{ ok: true } | { ok: false; error: { message: string } }>, success: string) =>
    startTransition(async () => {
      const result = await task();
      setDialog(null);
      if (!result.ok) {
        toast({ tone: "error", title: result.error.message });
        return;
      }
      toast({ tone: "success", title: success });
      router.refresh();
    });

  return (
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" size="sm" onClick={() => setDialog("edit")}>
        <Pencil aria-hidden />
        {c.edit}
        <span className="sr-only">（{coupon.code}）</span>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label={c.moreActions(coupon.code)} size="icon-sm" disabled={pending}>
            <MoreHorizontal aria-hidden />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {coupon.isActive ? (
            <DropdownMenuItem onSelect={() => run(() => setCouponActiveAction({ couponId: coupon.id, isActive: false }), c.toast.deactivated)}>
              <EyeOff aria-hidden />
              {c.deactivate}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => run(() => setCouponActiveAction({ couponId: coupon.id, isActive: true }), c.toast.activated)}>
              <Eye aria-hidden />
              {c.activate}
            </DropdownMenuItem>
          )}
          {coupon.orderCount === 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem tone="danger" onSelect={() => setDialog("delete")}>
                <Trash2 aria-hidden />
                {c.delete}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        {dialog === "edit" && <CouponDialogContent coupon={coupon} onDone={() => setDialog(null)} />}
        {dialog === "delete" && (
          <ModalContent
            title={c.deleteTitle(coupon.code)}
            description={c.deleteBody}
            illustration={<Moko mood="confused" className="w-20" />}
            footer={
              <>
                <DialogClose asChild>
                  <Button variant="secondary">{c.cancel}</Button>
                </DialogClose>
                <Button variant="danger" onClick={() => run(() => deleteCouponAction({ couponId: coupon.id }), c.toast.deleted)} loading={pending}>
                  {c.deleteConfirm}
                </Button>
              </>
            }
          />
        )}
      </Dialog>
    </div>
  );
}
