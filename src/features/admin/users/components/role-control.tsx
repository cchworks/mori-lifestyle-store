"use client";

import { ShieldCheck, ShieldOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Moko } from "@/components/illustrations/moko";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, ModalContent } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { t } from "@/lib/i18n";
import { setUserRoleAction } from "../actions";
import type { UserRole } from "../schemas";

const u = t.admin.users;

/** Promote / demote with a confirmation. Hidden for the admin's own account. */
export function RoleControl({ userId, name, role, isSelf }: { userId: string; name: string; role: UserRole; isSelf: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const next: UserRole = role === "admin" ? "customer" : "admin";

  if (isSelf) return <p className="text-body-sm text-fg-muted">{u.selfNote}</p>;

  const confirm = () =>
    startTransition(async () => {
      const result = await setUserRoleAction({ userId, role: next });
      setOpen(false);
      if (!result.ok) {
        toast({ tone: "error", title: result.error.message });
        return;
      }
      toast({ tone: "success", title: u.toast.roleChanged(name, u.roles[result.data.role]) });
      router.refresh();
    });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant={next === "admin" ? "primary" : "secondary"} className={next === "customer" ? "text-danger" : undefined} onClick={() => setOpen(true)}>
        {next === "admin" ? <ShieldCheck aria-hidden /> : <ShieldOff aria-hidden />}
        {next === "admin" ? u.makeAdmin : u.removeAdmin}
      </Button>
      {open && (
        <ModalContent
          title={u.roleTitle[next]}
          description={u.roleBody[next](name)}
          illustration={<Moko mood={next === "admin" ? "wave" : "confused"} className="w-20" />}
          footer={
            <>
              <DialogClose asChild>
                <Button variant="secondary">{u.cancel}</Button>
              </DialogClose>
              <Button variant={next === "admin" ? "primary" : "danger"} onClick={confirm} loading={pending}>
                {u.confirm}
              </Button>
            </>
          }
        />
      )}
    </Dialog>
  );
}
