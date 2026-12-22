"use client";

import { Archive, ArchiveRestore, Eye, EyeOff, MoreHorizontal, Pencil, Store, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Moko } from "@/components/illustrations/moko";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog, DialogClose, ModalContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { t } from "@/lib/i18n";
import { deleteProductAction, setProductStatusAction } from "../actions";
import type { ProductStatus } from "../schemas";

const p = t.admin.products;

interface ProductRowActionsProps {
  product: { id: string; name: string; slug: string; status: ProductStatus };
  /** On the edit page: no Edit link, and a delete returns to the list */
  context?: "row" | "page";
}

/** Edit / publish / archive / delete for one product row. Every change is re-checked on the server. */
export function ProductRowActions({ product, context = "row" }: ProductRowActionsProps) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const setStatus = (status: ProductStatus) =>
    startTransition(async () => {
      const result = await setProductStatusAction({ productId: product.id, status });
      if (!result.ok) {
        toast({ tone: "error", title: result.error.message });
        return;
      }
      toast({ tone: "success", title: p.toast.status(p.status[status]) });
      router.refresh();
    });

  const remove = () =>
    startTransition(async () => {
      const result = await deleteProductAction({ productId: product.id });
      setConfirmOpen(false);
      if (!result.ok) {
        toast({ tone: "error", title: result.error.message });
        return;
      }
      toast({ tone: "success", title: p.toast.deleted });
      if (context === "page") router.replace("/admin/products");
      else router.refresh();
    });

  return (
    <div className="flex items-center justify-end gap-1">
      {context === "row" && (
        <Button asChild variant="ghost" size="sm">
          <Link href={`/admin/products/${product.id}`}>
            <Pencil aria-hidden />
            {p.edit}
          </Link>
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label={p.moreActions(product.name)} size="icon-sm" disabled={pending}>
            <MoreHorizontal aria-hidden />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {product.status === "active" && (
            <DropdownMenuItem asChild>
              <Link href={`/products/${product.slug}`} target="_blank">
                <Store aria-hidden />
                {p.viewInShop}
              </Link>
            </DropdownMenuItem>
          )}
          {product.status !== "active" && (
            <DropdownMenuItem onSelect={() => setStatus("active")}>
              <Eye aria-hidden />
              {p.publish}
            </DropdownMenuItem>
          )}
          {product.status === "active" && (
            <DropdownMenuItem onSelect={() => setStatus("draft")}>
              <EyeOff aria-hidden />
              {p.unpublish}
            </DropdownMenuItem>
          )}
          {product.status === "archived" ? (
            <DropdownMenuItem onSelect={() => setStatus("draft")}>
              <ArchiveRestore aria-hidden />
              {p.restore}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setStatus("archived")}>
              <Archive aria-hidden />
              {p.archive}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem tone="danger" onSelect={() => setConfirmOpen(true)}>
            <Trash2 aria-hidden />
            {p.delete}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <ModalContent
          title={p.deleteTitle(product.name)}
          description={p.deleteBody}
          illustration={<Moko mood="confused" className="w-20" />}
          footer={
            <>
              <DialogClose asChild>
                <Button variant="secondary">{p.cancel}</Button>
              </DialogClose>
              <Button variant="danger" onClick={remove} loading={pending}>
                {p.deleteConfirm}
              </Button>
            </>
          }
        />
      </Dialog>
    </div>
  );
}
