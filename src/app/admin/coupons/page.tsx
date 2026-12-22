import { Suspense } from "react";
import { NewCouponButton } from "@/features/admin/coupons/components/coupon-row-actions";
import { CouponTable } from "@/features/admin/coupons/components/coupon-table";
import { couponListParamsSchema } from "@/features/admin/coupons/schemas";
import { AdminPageHeader, AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.coupons.title };

export default function AdminCouponsPage({ searchParams }: PageProps<"/admin/coupons">) {
  return (
    <div className="flex flex-col">
      <AdminPageHeader title={t.admin.coupons.title} description={t.admin.coupons.body} actions={<NewCouponButton />} />
      <Suspense fallback={<AdminPageSkeleton />}>
        {searchParams.then((sp) => (
          <CouponTable params={couponListParamsSchema.parse(sp)} />
        ))}
      </Suspense>
    </div>
  );
}
