import { randomUUID } from "node:crypto";
import { serviceClient, signedInClient } from "./support/supabase";
import { writeState, type E2EState, type TestUser } from "./support/state";

/** Creates the temporary accounts, picks a product and places customer B's order. */
export default async function globalSetup() {
  const svc = serviceClient();
  const tag = randomUUID().slice(0, 8);
  const password = `E2e-${randomUUID()}-9a`;

  const createUser = async (role: string, name: string): Promise<TestUser> => {
    const email = `e2e-${role}-${tag}@example.com`;
    const { data, error } = await svc.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: name } });
    if (error) throw new Error(`create ${role}: ${error.message}`);
    return { id: data.user.id, email, name };
  };

  const customerA = await createUser("cust-a", "測試小花");
  const customerB = await createUser("cust-b", "測試小森");
  const admin = await createUser("admin", "測試店長");
  const promoted = await svc.from("profiles").update({ role: "admin" }).eq("id", admin.id);
  if (promoted.error) throw new Error(`promote admin: ${promoted.error.message}`);

  const products = await svc
    .from("products")
    .select("id, slug, name, product_variants(id, price, stock_quantity, is_active)")
    .eq("status", "active")
    .order("slug");
  if (products.error) throw new Error(`products: ${products.error.message}`);
  const pick = products.data.find((p) => {
    const active = p.product_variants.filter((v) => v.is_active);
    return active.length === 1 && (active[0]?.stock_quantity ?? 0) >= 5;
  });
  const variant = pick?.product_variants.find((v) => v.is_active);
  if (!pick || !variant) throw new Error("no active single-variant product with stock ≥ 5 to test with");

  const b = await signedInClient(customerB.email, password);
  const placed = await b.rpc("place_order", {
    p_items: [{ variant_id: variant.id, quantity: 1 }],
    p_shipping_method: "convenience_store",
    p_pickup: { recipient_name: "測試小森", phone: "0912345678", store_name: "E2E 門市" },
  });
  if (placed.error) throw new Error(`place B's order: ${placed.error.message}`);
  const order = placed.data as { order_id: string; order_number: string };

  const state: E2EState = {
    tag,
    password,
    customerA,
    customerB,
    admin,
    product: { id: pick.id, slug: pick.slug, name: pick.name, variantId: variant.id, price: variant.price },
    otherOrder: { id: order.order_id, number: order.order_number },
  };
  writeState(state);
}
