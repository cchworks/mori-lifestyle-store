// Live check of checkout & orders against the linked Supabase project.
// Creates, with the secret key: two pre-confirmed users (no emails sent), one
// temporary product with a single variant (stock 1) and a temporary coupon.
// Then, as those members (publishable key + RLS): concurrent orders for the last
// unit, coupon rules, RLS on orders/addresses, payment, cancel and expiry.
// Everything created is deleted at the end. Prints no key values.
// Usage: npm run db:verify-orders
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

for (const file of [".env.local", ".env"]) {
  try {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* optional */
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !publishable || !secret) {
  console.error("FAIL  NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY must be set in .env.local");
  process.exitCode = 1;
} else {
  await run();
}

async function run() {
  const opts = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient(url, secret, opts);
  const anon = createClient(url, publishable, opts);
  const password = `Ord-${randomUUID()}-9a`;
  const tag = randomUUID().slice(0, 8);
  const users = [];
  let productId = null;
  let couponId = null;
  let failed = 0;
  const check = (ok, label, detail = "") => {
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
    if (!ok) failed++;
  };
  const must = async (query, label) => {
    const { data, error } = await query;
    if (error) throw new Error(`${label}: ${error.code ?? ""} ${error.message}`);
    return data;
  };

  try {
    // --- fixtures (secret key) -------------------------------------------------
    const category = await must(admin.from("categories").select("id").eq("is_active", true).limit(1).single(), "category");
    const product = await must(
      admin
        .from("products")
        .insert({ category_id: category.id, slug: `zz-verify-${tag}`, name: `驗證用商品 ${tag}`, status: "active", tint: "mochi", art: { kind: "mug", tone: "sakura" }, published_at: new Date().toISOString() })
        .select("id")
        .single(),
      "insert product",
    );
    productId = product.id;
    const variant = await must(
      admin.from("product_variants").insert({ product_id: productId, sku: `ZZ-VERIFY-${tag.toUpperCase()}`, name: "標準款", price: 500, stock_quantity: 1, is_default: true }).select("id").single(),
      "insert variant",
    );
    const code = `ZZ${tag.toUpperCase()}`;
    const coupon = await must(
      admin.from("coupons").insert({ code, description: "verify", discount_type: "fixed_amount", discount_value: 100, min_subtotal: 0, per_user_limit: 1 }).select("id").single(),
      "insert coupon",
    );
    couponId = coupon.id;

    const mk = async (name) => {
      const { data, error } = await admin.auth.admin.createUser({ email: `ord-${name}-${tag}@example.com`, password, email_confirm: true, user_metadata: { display_name: `Order ${name}` } });
      if (error) throw new Error(`createUser ${name}: ${error.message}`);
      users.push(data.user.id);
      const client = createClient(url, publishable, opts);
      const { error: e } = await client.auth.signInWithPassword({ email: data.user.email, password });
      if (e) throw new Error(`sign in ${name}: ${e.message}`);
      return { id: data.user.id, client };
    };
    const A = await mk("a");
    const B = await mk("b");
    const item = (quantity = 1) => [{ variant_id: variant.id, quantity }];
    const pickup = { recipient_name: "驗證", phone: "0912345678", store_name: "森林門市" };

    // --- anon ------------------------------------------------------------------
    const anonQuote = await anon.rpc("quote_checkout", { p_items: item() });
    check(!!anonQuote.error, "anon cannot quote", anonQuote.error?.message);
    const anonOrders = await anon.from("orders").select("id");
    check(!!anonOrders.error || anonOrders.data.length === 0, "anon reads no orders");

    // --- quote + coupon --------------------------------------------------------
    const q = await A.client.rpc("quote_checkout", { p_items: item(), p_shipping_method: "convenience_store", p_coupon_code: code.toLowerCase() });
    check(!q.error && q.data.subtotal === 500 && q.data.discount_total === 100 && q.data.shipping_fee === 60 && q.data.total === 460, "quote: 500 − 100 coupon + 60 store shipping = 460", q.error?.message ?? `total ${q.data?.total}`);
    const tooMany = await A.client.rpc("quote_checkout", { p_items: item(2) });
    check(!tooMany.error && tooMany.data.can_place === false && tooMany.data.lines[0].status === "insufficient_stock", "quote flags quantity above stock");

    // --- address RLS -----------------------------------------------------------
    const addrA = await must(
      A.client.from("addresses").insert({ user_id: A.id, recipient_name: "驗證 A", phone: "0912345678", postal_code: "106", city: "臺北市", district: "大安區", address_line1: "森林路 1 號" }).select("id").single(),
      "A inserts address",
    );
    const spoof = await B.client.from("addresses").insert({ user_id: A.id, recipient_name: "x", phone: "0912345678", postal_code: "106", city: "臺北市", district: "大安區", address_line1: "x" });
    check(!!spoof.error, "B cannot add an address for A");
    const bSees = await B.client.from("addresses").select("id").eq("id", addrA.id);
    check(bSees.data?.length === 0, "B cannot read A's address");
    const bUses = await B.client.rpc("place_order", { p_items: item(), p_shipping_method: "home_delivery", p_address_id: addrA.id });
    check(bUses.error?.message === "MORI_ADDRESS_NOT_FOUND", "B cannot ship to A's address", bUses.error?.message);

    // --- concurrency: two members race for the last unit ----------------------
    const [ra, rb] = await Promise.all([
      A.client.rpc("place_order", { p_items: item(), p_shipping_method: "home_delivery", p_address_id: addrA.id, p_coupon_code: code }),
      B.client.rpc("place_order", { p_items: item(), p_shipping_method: "convenience_store", p_pickup: pickup }),
    ]);
    const winners = [ra, rb].filter((r) => !r.error);
    const loser = [ra, rb].find((r) => r.error);
    check(winners.length === 1, "only one of two simultaneous orders gets the last unit", `${winners.length} succeeded`);
    check(loser?.error?.message === "MORI_OUT_OF_STOCK", "the other is told it is out of stock", loser?.error?.message);
    const stockAfter = await must(admin.from("product_variants").select("stock_quantity").eq("id", variant.id).single(), "stock");
    check(stockAfter.stock_quantity === 0, "stock never goes below zero", `stock ${stockAfter.stock_quantity}`);

    const winnerIsA = !ra.error;
    const owner = winnerIsA ? A : B;
    const other = winnerIsA ? B : A;
    const order = (winnerIsA ? ra : rb).data;
    check(/^MORI-\d{8}-[A-Z0-9]{6}$/.test(order.order_number), "order number format", order.order_number);
    check(order.total === (winnerIsA ? 480 : 560), "order total computed in the database", `${order.total}`);

    // --- order RLS -------------------------------------------------------------
    const otherSees = await other.client.from("orders").select("id").eq("id", order.order_id);
    check(otherSees.data?.length === 0, "the other member cannot read this order");
    const otherItems = await other.client.from("order_items").select("id").eq("order_id", order.order_id);
    check(otherItems.data?.length === 0, "the other member cannot read its items");
    const tamper = await owner.client.from("orders").update({ total: 1 }).eq("id", order.order_id).select("id");
    check(!!tamper.error || tamper.data.length === 0, "the owner cannot change the total directly");
    const forge = await owner.client.from("orders").insert({ order_number: "MORI-20000101-FORGED", user_id: owner.id, subtotal: 1, shipping_fee: 0, total: 1, shipping_method: "home_delivery", shipping_address: {}, expires_at: new Date().toISOString() });
    check(!!forge.error, "members cannot insert orders directly");
    const otherPays = await other.client.rpc("pay_order_simulated", { p_order_id: order.order_id, p_succeed: true });
    check(otherPays.error?.message === "MORI_ORDER_NOT_FOUND", "the other member cannot pay it", otherPays.error?.message);

    // --- payment ---------------------------------------------------------------
    const declined = await owner.client.rpc("pay_order_simulated", { p_order_id: order.order_id, p_succeed: false });
    check(declined.data?.declined === true, "declined payment keeps the order pending");
    const paid = await owner.client.rpc("pay_order_simulated", { p_order_id: order.order_id, p_succeed: true });
    check(paid.data?.status === "paid", "simulated payment succeeds", paid.error?.message);
    const again = await owner.client.rpc("pay_order_simulated", { p_order_id: order.order_id, p_succeed: true });
    check(again.error?.message === "MORI_ORDER_NOT_PAYABLE", "a paid order cannot be paid twice", again.error?.message);
    const cancelPaid = await owner.client.rpc("cancel_order", { p_order_id: order.order_id });
    check(cancelPaid.error?.message === "MORI_ORDER_NOT_CANCELLABLE", "a paid order cannot be cancelled by the member", cancelPaid.error?.message);
    const history = await owner.client.from("order_status_history").select("to_status").eq("order_id", order.order_id).order("created_at");
    check(history.data?.map((h) => h.to_status).join(",") === "pending_payment,paid", "status history is recorded", history.data?.map((h) => h.to_status).join(","));

    // --- coupon per-user limit -------------------------------------------------
    await must(admin.from("product_variants").update({ stock_quantity: 3 }).eq("id", variant.id), "restock");
    if (winnerIsA) {
      const reuse = await A.client.rpc("place_order", { p_items: item(), p_shipping_method: "home_delivery", p_address_id: addrA.id, p_coupon_code: code });
      check(reuse.error?.message === "MORI_COUPON_ALREADY_USED", "a member cannot use the same coupon twice", reuse.error?.message);
    } else {
      check(true, "coupon reuse (skipped: B won the race, A never used the coupon)");
    }

    // --- cancel restocks -------------------------------------------------------
    const second = await B.client.rpc("place_order", { p_items: item(2), p_shipping_method: "convenience_store", p_pickup: pickup });
    check(!second.error, "second order placed", second.error?.message);
    const mid = await must(admin.from("product_variants").select("stock_quantity").eq("id", variant.id).single(), "stock");
    const cancelled = await B.client.rpc("cancel_order", { p_order_id: second.data.order_id });
    const afterCancel = await must(admin.from("product_variants").select("stock_quantity").eq("id", variant.id).single(), "stock");
    check(!cancelled.error && mid.stock_quantity === 1 && afterCancel.stock_quantity === 3, "cancel puts the stock back", `${mid.stock_quantity} → ${afterCancel.stock_quantity}`);

    // --- expiry ----------------------------------------------------------------
    const third = await B.client.rpc("place_order", { p_items: item(1), p_shipping_method: "convenience_store", p_pickup: pickup });
    await must(admin.from("orders").update({ expires_at: new Date(Date.now() - 60_000).toISOString() }).eq("id", third.data.order_id), "expire order");
    const late = await B.client.rpc("pay_order_simulated", { p_order_id: third.data.order_id, p_succeed: true });
    const afterExpiry = await must(admin.from("product_variants").select("stock_quantity").eq("id", variant.id).single(), "stock");
    check(late.data?.expired === true && afterExpiry.stock_quantity === 3, "an expired order cannot be paid and its stock returns", `stock ${afterExpiry.stock_quantity}`);
  } catch (error) {
    failed++;
    console.error(`FAIL  ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    // Orders first (they restrict deleting profiles and products), then fixtures.
    const cleanup = async (label, query) => {
      const { error } = await query;
      if (error) {
        failed++;
        console.error(`FAIL  cleanup ${label}: ${error.message}`);
      }
    };
    if (users.length) await cleanup("orders", admin.from("orders").delete().in("user_id", users));
    for (const id of users) {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) {
        failed++;
        console.error(`FAIL  cleanup user: ${error.message}`);
      }
    }
    if (productId) await cleanup("product", admin.from("products").delete().eq("id", productId));
    if (couponId) await cleanup("coupon", admin.from("coupons").delete().eq("id", couponId));
    console.log(failed === 0 ? "\nAll order checks passed; temporary users, product and coupon deleted." : `\n${failed} check(s) failed.`);
    process.exitCode = failed === 0 ? 0 : 1;
  }
}
