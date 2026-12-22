"use client";

import { Menu } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/ui/button";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import { t } from "@/lib/i18n";
import { AdminNav } from "./admin-nav";

export function AdminMobileMenu() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton label={t.admin.openMenu} onClick={() => setOpen(true)} className="lg:hidden">
        <Menu aria-hidden />
      </IconButton>
      <Dialog open={open} onOpenChange={setOpen}>
        <SheetContent side="left" title={t.admin.brand} srDescription={t.admin.menuTitle}>
          <nav aria-label={t.admin.menuTitle} className="px-4 py-5">
            <AdminNav onNavigate={() => setOpen(false)} />
          </nav>
        </SheetContent>
      </Dialog>
    </>
  );
}
