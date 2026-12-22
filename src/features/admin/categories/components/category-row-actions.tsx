"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, MoreHorizontal, Pencil, Plus, Store, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Moko } from "@/components/illustrations/moko";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog, DialogClose, ModalContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { t } from "@/lib/i18n";
import { deleteCategoryAction, moveCategoryAction, setCategoryActiveAction } from "../actions";
import type { AdminCategory } from "../types";
import { CategoryDialogContent } from "./category-dialog";

const c = t.admin.categories;

/** Header button: opens the create form. */
export function NewCategoryButton() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        {c.new}
      </Button>
      {open && <CategoryDialogContent category={null} onDone={() => setOpen(false)} />}
    </Dialog>
  );
}

interface CategoryRowActionsProps {
  category: AdminCategory;
  /** Reordering only makes sense on the unfiltered list */
  canMove: boolean;
  isFirst: boolean;
  isLast: boolean;
}

/** Edit / move / show-hide / delete for one category. Every change is re-checked on the server. */
export function CategoryRowActions({ category, canMove, isFirst, isLast }: CategoryRowActionsProps) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"edit" | "deactivate" | "delete" | null>(null);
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

  const setActive = (isActive: boolean) =>
    run(() => setCategoryActiveAction({ categoryId: category.id, isActive }), isActive ? c.toast.activated : c.toast.deactivated);
  const move = (direction: "up" | "down") => run(() => moveCategoryAction({ categoryId: category.id, direction }), c.toast.moved);

  return (
    <div className="flex items-center justify-end gap-1">
      {canMove && (
        <>
          <IconButton label={c.moveUp(category.name)} size="icon-sm" disabled={pending || isFirst} onClick={() => move("up")}>
            <ArrowUp aria-hidden />
          </IconButton>
          <IconButton label={c.moveDown(category.name)} size="icon-sm" disabled={pending || isLast} onClick={() => move("down")}>
            <ArrowDown aria-hidden />
          </IconButton>
        </>
      )}
      <Button variant="ghost" size="sm" onClick={() => setDialog("edit")}>
        <Pencil aria-hidden />
        {c.edit}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label={c.moreActions(category.name)} size="icon-sm" disabled={pending}>
            <MoreHorizontal aria-hidden />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {category.isActive && (
            <DropdownMenuItem asChild>
              <Link href={`/categories/${category.slug}`} target="_blank">
                <Store aria-hidden />
                {c.viewInShop}
              </Link>
            </DropdownMenuItem>
          )}
          {category.isActive ? (
            <DropdownMenuItem onSelect={() => setDialog("deactivate")}>
              <EyeOff aria-hidden />
              {c.deactivate}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setActive(true)}>
              <Eye aria-hidden />
              {c.activate}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem tone="danger" onSelect={() => setDialog("delete")}>
            <Trash2 aria-hidden />
            {c.delete}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        {dialog === "edit" && <CategoryDialogContent category={category} onDone={() => setDialog(null)} />}
        {dialog === "deactivate" && (
          <ModalContent
            title={c.deactivateTitle(category.name)}
            description={c.deactivateBody(category.productCount)}
            illustration={<Moko mood="sleepy" className="w-20" />}
            footer={
              <>
                <DialogClose asChild>
                  <Button variant="secondary">{c.cancel}</Button>
                </DialogClose>
                <Button onClick={() => setActive(false)} loading={pending}>
                  {c.deactivateConfirm}
                </Button>
              </>
            }
          />
        )}
        {dialog === "delete" && (
          <ModalContent
            title={c.deleteTitle(category.name)}
            description={c.deleteBody}
            illustration={<Moko mood="confused" className="w-20" />}
            footer={
              <>
                <DialogClose asChild>
                  <Button variant="secondary">{c.cancel}</Button>
                </DialogClose>
                <Button variant="danger" onClick={() => run(() => deleteCategoryAction({ categoryId: category.id }), c.toast.deleted)} loading={pending}>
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
