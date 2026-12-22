// Live check of the admin product features against the linked Supabase project.
// Creates, with the secret key: two pre-confirmed users (no emails sent); one of
// them is made admin through profiles.role. Then, as anon / customer / admin
// (publishable key + RLS): admin RPCs, product CRUD, stock audit, product_images
// RLS and Storage bucket policies, categories, inventory, and order status
// changes (state machine, refunds, tracking), coupons and members. Everything created is deleted at the end.
// Prints no key values. Usage: npm run db:verify-admin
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
const BUCKET = "product-images";
// 1×1 transparent PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

if (!url || !publishable || !secret) {
  console.error("FAIL  NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY must be set in .env.local");
  process.exitCode = 1;
} else {
  await run();
}

async function run() {
  const opts = { auth: { persistSession: false, autoRefreshToken: false } };
  const service = createClient(url, secret, opts);
  const anon = createClient(url, publishable, opts);
  const password = `Adm-${randomUUID()}-9a`;
  const tag = randomUUID().slice(0, 8);
  const users = [];
  const productIds = new Set();
  const files = new Set();
  let originalOrder = null;
  const couponIds = [];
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
  const refused = (res) => !!res.error && (res.error.message === "MORI_FORBIDDEN" || res.error.code === "42501");

  try {
    const category = await must(service.from("categories").select("id").eq("is_active", true).limit(1).single(), "category");
    const mk = async (name) => {
      const { data, error } = await service.auth.admin.createUser({ email: `adm-${name}-${tag}@example.com`, password, email_confirm: true, user_metadata: { display_name: `Admin check ${name}` } });
      if (error) throw new Error(`createUser ${name}: ${error.message}`);
      users.push(data.user.id);
      const client = createClient(url, publishable, opts);
      const { error: e } = await client.auth.signInWithPassword({ email: data.user.email, password });
      if (e) throw new Error(`sign in ${name}: ${e.message}`);
      return { id: data.user.id, client };
    };
    const C = await mk("customer");
    const A = await mk("admin");
    await must(service.from("profiles").update({ role: "admin" }).eq("id", A.id), "grant admin");

    const product = (over = {}) => ({
      category_id: category.id,
      slug: `zz-admin-${tag}`,
      name: `後台驗證商品 ${tag}`,
      short_description: "",
      description: "",
      status: "draft",
      tags: ["new"],
      option_name: "顏色",
      tint: "mochi",
      art: { kind: "mug", tone: "sakura" },
      features: ["驗證"],
      specs: [],
      featured_rank: null,
      ...over,
    });
    const sku = (s) => `ZZ-ADM-${tag.toUpperCase()}-${s}`;
    const variants = [
      { sku: sku("A"), name: "粉色", price: 480, compare_at_price: null, stock_quantity: 5, is_default: true, is_active: true },
      { sku: sku("B"), name: "白色", price: 520, compare_at_price: 600, stock_quantity: 0, is_default: false, is_active: true },
    ];

    // --- who is admin ------------------------------------------------------------
    check((await anon.rpc("is_admin")).data !== true, "anon is never admin (no execute grant, or false)");
    check((await C.client.rpc("is_admin")).data === false, "customer is not admin");
    check((await A.client.rpc("is_admin")).data === true, "admin is admin (profiles.role set with the secret key)");
    const selfPromote = await C.client.from("profiles").update({ role: "admin" }).eq("id", C.id).select("role");
    check(!!selfPromote.error || selfPromote.data.length === 0 || selfPromote.data[0].role !== "admin", "a customer cannot make themselves admin");

    // --- refusals ----------------------------------------------------------------
    check(!!(await anon.rpc("admin_dashboard", { p_days: 30 })).error, "anon cannot call admin_dashboard");
    check(refused(await C.client.rpc("admin_dashboard", { p_days: 30 })), "customer gets MORI_FORBIDDEN from admin_dashboard");
    check(refused(await C.client.rpc("admin_save_product", { p_product_id: null, p_product: product(), p_variants: variants })), "customer cannot create products");
    const customerInsert = await C.client.from("products").insert({ category_id: category.id, slug: `zz-c-${tag}`, name: "x", tint: "mochi", art: {} });
    check(!!customerInsert.error, "customer cannot insert products directly", customerInsert.error?.code);

    // --- dashboard -----------------------------------------------------------------
    const dash = await A.client.rpc("admin_dashboard", { p_days: 7 });
    check(!dash.error && dash.data.days === 7 && dash.data.series.length === 7 && "low_stock" in dash.data, "admin_dashboard returns 7 daily points and all sections", dash.error?.message);
    const clamped = await A.client.rpc("admin_dashboard", { p_days: 1000 });
    check(!clamped.error && clamped.data.days === 90, "admin_dashboard clamps the range to 90 days");

    // --- create ----------------------------------------------------------------------
    const created = await A.client.rpc("admin_save_product", { p_product_id: null, p_product: product(), p_variants: variants });
    check(!created.error && typeof created.data === "string", "admin creates a product with 2 variants", created.error?.message);
    const id = created.data;
    productIds.add(id);
    const saved = await must(service.from("product_variants").select("sku, price, compare_at_price, stock_quantity, is_default, sort_order").eq("product_id", id).order("sort_order"), "read variants");
    check(
      saved.length === 2 && saved[0].is_default && saved[0].price === 480 && saved[1].compare_at_price === 600 && saved[1].stock_quantity === 0,
      "variants are stored with their prices, stock and order",
      JSON.stringify(saved),
    );
    const restock = await must(service.from("inventory_adjustments").select("delta, reason").eq("reason", "restock").in("variant_id", (await must(service.from("product_variants").select("id").eq("product_id", id), "ids")).map((v) => v.id)), "restock log");
    check(restock.length === 1 && restock[0].delta === 5, "initial stock of a new variant is logged as restock");
    const draftForCustomer = await C.client.from("products").select("id").eq("id", id);
    check(!draftForCustomer.error && draftForCustomer.data.length === 0, "drafts are hidden from customers");
    const draftForAdmin = await A.client.from("products").select("id").eq("id", id);
    check(draftForAdmin.data?.length === 1, "admins see drafts");

    const dupSlug = await A.client.rpc("admin_save_product", { p_product_id: null, p_product: product(), p_variants: variants.map((v) => ({ ...v, sku: `${v.sku}-2` })) });
    check(dupSlug.error?.message === "MORI_SLUG_TAKEN", "a taken slug raises MORI_SLUG_TAKEN", dupSlug.error?.message);
    const twoDefaults = await A.client.rpc("admin_save_product", { p_product_id: null, p_product: product({ slug: `zz-admin-${tag}-x` }), p_variants: variants.map((v) => ({ ...v, sku: `${v.sku}-3`, is_default: true })) });
    check(twoDefaults.error?.message === "MORI_INVALID_VARIANTS", "two default variants raise MORI_INVALID_VARIANTS", twoDefaults.error?.message);

    // --- update: stock change is audited, removed variant is deleted --------------------
    const current = await must(service.from("product_variants").select("id, sku").eq("product_id", id), "variants");
    const vA = current.find((v) => v.sku === sku("A"));
    const updated = await A.client.rpc("admin_save_product", {
      p_product_id: id,
      p_product: product({ name: `後台驗證商品 ${tag}（改）` }),
      p_variants: [{ ...variants[0], id: vA.id, stock_quantity: 8 }],
    });
    check(!updated.error, "admin updates the product", updated.error?.message);
    const audit = await must(service.from("inventory_adjustments").select("delta, reason, created_by").eq("variant_id", vA.id).order("id"), "audit");
    check(audit.some((a) => a.delta === 3 && a.reason === "manual_correction" && a.created_by === A.id), "a stock change 5 → 8 is logged in inventory_adjustments by the admin", JSON.stringify(audit));
    const left = await must(service.from("product_variants").select("sku").eq("product_id", id), "variants after");
    check(left.length === 1 && left[0].sku === sku("A"), "a never-ordered variant left out of the list is deleted");

    // --- status ------------------------------------------------------------------------
    check(refused(await C.client.rpc("admin_set_product_status", { p_product_id: id, p_status: "active" })), "customer cannot publish");
    const pub = await A.client.rpc("admin_set_product_status", { p_product_id: id, p_status: "active" });
    check(!pub.error, "admin publishes", pub.error?.message);
    const live = await anon.from("products").select("id, published_at").eq("id", id);
    check(live.data?.length === 1 && !!live.data[0].published_at, "published products are visible to anon with published_at set");

    // --- storage + product_images --------------------------------------------------------
    const path = `${id}/${randomUUID()}.png`;
    const customerUpload = await C.client.storage.from(BUCKET).upload(`${id}/${randomUUID()}.png`, PNG, { contentType: "image/png" });
    check(!!customerUpload.error, "customer cannot upload to product-images", customerUpload.error?.message);
    const wrongType = await A.client.storage.from(BUCKET).upload(`${id}/${randomUUID()}.png`, Buffer.from("hello"), { contentType: "text/plain" });
    check(!!wrongType.error, "the bucket refuses non-image types", wrongType.error?.message);
    const upload = await A.client.storage.from(BUCKET).upload(path, PNG, { contentType: "image/png" });
    check(!upload.error, "admin uploads an image", upload.error?.message);
    if (!upload.error) files.add(path);
    const customerImage = await C.client.from("product_images").insert({ product_id: id, storage_path: path, alt_text: "x" });
    check(!!customerImage.error, "customer cannot add product_images rows", customerImage.error?.code);
    const badFolder = await A.client.from("product_images").insert({ product_id: id, storage_path: `${randomUUID()}/${randomUUID()}.png`, alt_text: "x" });
    check(!!badFolder.error, "an image path outside the product's folder is rejected (CHECK)", badFolder.error?.code);
    const image = await A.client.from("product_images").insert({ product_id: id, storage_path: path, alt_text: "驗證圖片", width: 1, height: 1 }).select("id").single();
    check(!image.error, "admin records the image", image.error?.message);
    const anonImages = await anon.from("product_images").select("id").eq("product_id", id);
    check(anonImages.data?.length === 1, "anon reads images of an active product");
    const publicUrl = anon.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    const fetched = await fetch(publicUrl);
    check(fetched.ok && fetched.headers.get("content-type")?.startsWith("image/png"), "the public image URL serves the file", String(fetched.status));
    const customerDelete = await C.client.from("product_images").delete().eq("product_id", id).select("id");
    check(!customerDelete.error && customerDelete.data.length === 0, "customer cannot delete images (0 rows)");

    await A.client.rpc("admin_set_product_status", { p_product_id: id, p_status: "draft" });
    const hiddenImages = await anon.from("product_images").select("id").eq("product_id", id);
    check(hiddenImages.data?.length === 0, "images of a draft product are hidden from anon");

    // --- categories (stage 2) ----------------------------------------------------------------
    const catPayload = (over = {}) => ({ slug: `zz-cat-${tag}`, name: `驗證分類 ${tag}`, name_jp: "", icon_key: "home", tint: "sora", description: "", is_active: true, ...over });
    check(refused(await C.client.rpc("admin_save_category", { p_category_id: null, p_category: catPayload() })), "customer cannot create categories");
    const cat = await A.client.rpc("admin_save_category", { p_category_id: null, p_category: catPayload() });
    check(!cat.error && typeof cat.data === "string", "admin creates a category", cat.error?.message);
    const catId = cat.data;
    check((await anon.from("categories").select("id").eq("id", catId)).data?.length === 1, "an active category is visible to anon");
    const badIcon = await A.client.rpc("admin_save_category", { p_category_id: catId, p_category: catPayload({ icon_key: "rocket" }) });
    check(badIcon.error?.message === "MORI_INVALID_CATEGORY", "unknown icon is rejected", badIcon.error?.message);
    const dupCat = await A.client.rpc("admin_save_category", { p_category_id: null, p_category: catPayload({ name: "重複" }) });
    check(dupCat.error?.message === "MORI_SLUG_TAKEN", "a taken category slug raises MORI_SLUG_TAKEN");

    // move the test product into it, then hide the category: the product leaves the shop
    await A.client.rpc("admin_save_product", { p_product_id: id, p_product: product({ category_id: catId, status: "active" }), p_variants: [{ ...variants[0], id: vA.id, stock_quantity: 8 }] });
    await A.client.rpc("admin_set_product_status", { p_product_id: id, p_status: "active" });
    check((await anon.from("products").select("id").eq("id", id)).data?.length === 1, "product in the new category is visible");
    await A.client.rpc("admin_save_category", { p_category_id: catId, p_category: catPayload({ is_active: false }) });
    check((await anon.from("categories").select("id").eq("id", catId)).data?.length === 0, "a hidden category is invisible to anon");
    check((await anon.from("products").select("id").eq("id", id)).data?.length === 0, "products of a hidden category leave the shop");
    const delUsed = await A.client.rpc("admin_delete_category", { p_category_id: catId });
    check(delUsed.error?.message === "MORI_CATEGORY_HAS_PRODUCTS", "a category with products cannot be deleted", delUsed.error?.message);

    // reorder (restored in finally)
    originalOrder = (await must(service.from("categories").select("id").order("sort_order").order("name"), "order")).map((c) => c.id);
    check(refused(await C.client.rpc("admin_reorder_categories", { p_ids: originalOrder })), "customer cannot reorder categories");
    const moved = [catId, ...originalOrder.filter((x) => x !== catId)];
    const reorder = await A.client.rpc("admin_reorder_categories", { p_ids: moved });
    const now = (await must(service.from("categories").select("id").order("sort_order"), "order after")).map((c) => c.id);
    check(!reorder.error && now[0] === catId, "admin reorders categories", reorder.error?.message);
    const partial = await A.client.rpc("admin_reorder_categories", { p_ids: moved.slice(1) });
    check(partial.error?.message === "MORI_INVALID_CATEGORY", "an incomplete order list is rejected");

    // --- inventory (stage 2) -------------------------------------------------------------------
    check(refused(await C.client.rpc("admin_adjust_inventory", { p_variant_id: vA.id, p_reason: "restock", p_quantity: 5 })), "customer cannot adjust stock");
    const r1 = await A.client.rpc("admin_adjust_inventory", { p_variant_id: vA.id, p_reason: "restock", p_quantity: 5, p_note: "到貨" });
    check(!r1.error && r1.data === 13, "restock 8 + 5 = 13", r1.error?.message ?? String(r1.data));
    const r2 = await A.client.rpc("admin_adjust_inventory", { p_variant_id: vA.id, p_reason: "damaged", p_quantity: 3 });
    check(!r2.error && r2.data === 10, "damaged 13 − 3 = 10");
    const r3 = await A.client.rpc("admin_adjust_inventory", { p_variant_id: vA.id, p_reason: "damaged", p_quantity: 11 });
    check(r3.error?.message === "MORI_STOCK_NEGATIVE", "stock cannot go below zero");
    const r4 = await A.client.rpc("admin_adjust_inventory", { p_variant_id: vA.id, p_reason: "manual_correction", p_quantity: 4, p_note: "盤點" });
    check(!r4.error && r4.data === 4, "stock count sets 4");
    const r5 = await A.client.rpc("admin_adjust_inventory", { p_variant_id: vA.id, p_reason: "manual_correction", p_quantity: 4 });
    check(r5.error?.message === "MORI_NO_CHANGE", "the same count raises MORI_NO_CHANGE");
    const r6 = await A.client.rpc("admin_adjust_inventory", { p_variant_id: vA.id, p_reason: "order_placed", p_quantity: 1 });
    check(r6.error?.message === "MORI_INVALID_ADJUSTMENT", "order reasons are reserved for orders");
    const hist = await A.client.from("inventory_adjustments").select("delta, reason, created_by").eq("variant_id", vA.id).order("id");
    const last3 = (hist.data ?? []).slice(-3);
    check(!hist.error && last3.map((h) => `${h.reason}:${h.delta}`).join(",") === "restock:5,damaged:-3,manual_correction:-6" && last3.every((h) => h.created_by === A.id), "admin reads the history: every change logged", JSON.stringify(last3));
    const custHist = await C.client.from("inventory_adjustments").select("id").eq("variant_id", vA.id);
    check(!custHist.error && custHist.data.length === 0, "customers read no inventory history");
    const directLog = await A.client.from("inventory_adjustments").insert({ variant_id: vA.id, delta: 1, reason: "restock" });
    check(!!directLog.error, "history cannot be written directly, even by admins", directLog.error?.code);

    // --- orders (stage 3) ------------------------------------------------------------
    const oSku = sku("O");
    const oProduct = await A.client.rpc("admin_save_product", {
      p_product_id: null,
      p_product: product({ slug: `zz-admin-${tag}-o`, name: `訂單驗證商品 ${tag}`, status: "active" }),
      p_variants: [{ sku: oSku, name: "標準款", price: 300, compare_at_price: null, stock_quantity: 10, is_default: true, is_active: true }],
    });
    if (oProduct.error) throw new Error(`order product: ${oProduct.error.message}`);
    productIds.add(oProduct.data);
    const oVariant = await must(service.from("product_variants").select("id").eq("product_id", oProduct.data).single(), "order variant");
    const stockNow = async () => (await must(service.from("product_variants").select("stock_quantity").eq("id", oVariant.id).single(), "stock")).stock_quantity;
    const soldNow = async () => (await must(service.from("products").select("sold_count").eq("id", oProduct.data).single(), "sold")).sold_count;
    const pickup = { recipient_name: `驗證收件人${tag}`, phone: "0912345678", store_name: "7-ELEVEN 驗證門市" };
    const placeOrder = async (qty) => {
      const r = await C.client.rpc("place_order", { p_items: [{ variant_id: oVariant.id, quantity: qty }], p_shipping_method: "convenience_store", p_pickup: pickup });
      if (r.error) throw new Error(`place_order: ${r.error.message}`);
      return r.data;
    };
    const payOrder = async (id) => {
      const r = await C.client.rpc("pay_order_simulated", { p_order_id: id, p_succeed: true });
      if (r.error) throw new Error(`pay: ${r.error.message}`);
    };
    const move = (client, id, status, extra = {}) => client.rpc("admin_update_order_status", { p_order_id: id, p_status: status, ...extra });

    const o1 = await placeOrder(2);
    await payOrder(o1.order_id);
    check(refused(await move(C.client, o1.order_id, "processing")), "customer cannot change order status");
    check(!!(await move(anon, o1.order_id, "processing")).error, "anon cannot change order status");
    const tamper = await C.client.from("orders").update({ status: "delivered", tracking_number: "FAKE" }).eq("id", o1.order_id).select("id");
    check(!!tamper.error || tamper.data.length === 0, "customer cannot update orders directly");
    check(refused(await C.client.rpc("admin_set_tracking_number", { p_order_id: o1.order_id, p_tracking: "X1" })), "customer cannot set tracking numbers");

    // admin list search (same filter string as features/admin/orders/queries.ts)
    const pattern = `%驗證收件人${tag}%`;
    const found = await A.client.from("orders").select("id").or(`order_number.ilike.${pattern},contact_email.ilike.${pattern},shipping_address->>recipient_name.ilike.${pattern}`);
    check(!found.error && found.data.length === 1 && found.data[0].id === o1.order_id, "admin finds the order by recipient name", found.error?.message ?? String(found.data?.length));
    const byNumber = await A.client.from("orders").select("id").ilike("order_number", `%${o1.order_number.slice(-6)}%`);
    check(!byNumber.error && byNumber.data.some((r) => r.id === o1.order_id), "admin finds the order by number");
    const custSearch = await C.client.from("orders").select("id").neq("user_id", C.id);
    check(!custSearch.error && custSearch.data.length === 0, "customers read no one else's orders");

    const skip = await move(A.client, o1.order_id, "shipped", { p_tracking: "TW1" });
    check(skip.error?.message === "MORI_INVALID_TRANSITION", "paid cannot skip to shipped", skip.error?.message);
    const markPaid = await move(A.client, o1.order_id, "paid");
    check(markPaid.error?.message === "MORI_INVALID_TRANSITION", "admins cannot mark orders paid", markPaid.error?.message);
    const proc = await move(A.client, o1.order_id, "processing", { p_note: "開始撿貨" });
    check(!proc.error && proc.data === "processing", "paid → processing", proc.error?.message);
    const noTrack = await move(A.client, o1.order_id, "shipped");
    check(noTrack.error?.message === "MORI_TRACKING_REQUIRED", "shipping needs a tracking number", noTrack.error?.message);
    const ship = await move(A.client, o1.order_id, "shipped", { p_tracking: "TW-VERIFY-1" });
    check(!ship.error, "processing → shipped with a tracking number", ship.error?.message);
    const fix = await A.client.rpc("admin_set_tracking_number", { p_order_id: o1.order_id, p_tracking: "TW-VERIFY-2" });
    check(!fix.error, "admin fixes the tracking number", fix.error?.message);
    const mine = await C.client.from("orders").select("status, tracking_number, shipped_at").eq("id", o1.order_id).single();
    check(!mine.error && mine.data.status === "shipped" && mine.data.tracking_number === "TW-VERIFY-2" && !!mine.data.shipped_at, "the customer sees shipped + tracking number", JSON.stringify(mine.data));
    const early = await move(A.client, o1.order_id, "refunded");
    check(early.error?.message === "MORI_INVALID_TRANSITION", "shipped orders cannot be refunded before delivery");
    await move(A.client, o1.order_id, "delivered");
    const stockBefore = await stockNow();
    const soldBefore = await soldNow();
    const lateRefund = await move(A.client, o1.order_id, "refunded", { p_note: "退貨退款" });
    check(!lateRefund.error && (await stockNow()) === stockBefore && (await soldNow()) === soldBefore - 2, "delivered → refunded: stock unchanged, sold count −2", lateRefund.error?.message);
    const closed = await move(A.client, o1.order_id, "processing");
    check(closed.error?.message === "MORI_INVALID_TRANSITION", "refunded is final");
    const h1 = await must(A.client.from("order_status_history").select("from_status, to_status, changed_by, note").eq("order_id", o1.order_id).order("id"), "history");
    check(
      h1.map((h) => h.to_status).join(",") === "pending_payment,paid,processing,shipped,delivered,refunded" &&
        h1[1].changed_by === C.id &&
        h1[2].changed_by === A.id &&
        h1[2].note === "開始撿貨" &&
        h1[5].note === "退貨退款",
      "history records every step, who made it and the admin note",
      JSON.stringify(h1.map((h) => `${h.to_status}:${h.changed_by === A.id ? "A" : h.changed_by === C.id ? "C" : "?"}:${h.note ?? ""}`)),
    );
    const custHistory = await C.client.from("order_status_history").select("id").eq("order_id", o1.order_id);
    check(!custHistory.error && custHistory.data.length === 6, "the customer reads their own order history");

    const o2 = await placeOrder(3);
    await payOrder(o2.order_id);
    const s2 = await stockNow();
    const refund = await move(A.client, o2.order_id, "refunded");
    check(!refund.error && (await stockNow()) === s2 + 3, "paid → refunded returns 3 to stock", refund.error?.message);
    const refundLog = await must(A.client.from("inventory_adjustments").select("delta, reason, created_by").eq("order_id", o2.order_id).eq("reason", "order_refunded"), "refund log");
    check(refundLog.length === 1 && refundLog[0].delta === 3 && refundLog[0].created_by === A.id, "the refund is logged as order_refunded by the admin", JSON.stringify(refundLog));

    const o3 = await placeOrder(1);
    const s3 = await stockNow();
    const cancel = await move(A.client, o3.order_id, "cancelled", { p_note: "客人來電取消" });
    const o3Row = await must(service.from("orders").select("status, cancel_reason").eq("id", o3.order_id).single(), "o3");
    check(!cancel.error && o3Row.status === "cancelled" && o3Row.cancel_reason === "admin" && (await stockNow()) === s3 + 1, "admin cancels a pending order: stock returned", cancel.error?.message ?? JSON.stringify(o3Row));
    check((await move(A.client, "00000000-0000-4000-8000-000000000000", "cancelled")).error?.message === "MORI_ORDER_NOT_FOUND", "unknown orders raise MORI_ORDER_NOT_FOUND");

    // product form leaves stock out: the current stock stays
    const keepStock = await stockNow();
    const saveNoStock = await A.client.rpc("admin_save_product", {
      p_product_id: oProduct.data,
      p_product: product({ slug: `zz-admin-${tag}-o`, name: `訂單驗證商品 ${tag}`, status: "active" }),
      p_variants: [{ id: oVariant.id, sku: oSku, name: "標準款", price: 320, compare_at_price: null, is_default: true, is_active: true }],
    });
    const after = await must(service.from("product_variants").select("stock_quantity, price").eq("id", oVariant.id).single(), "after save");
    check(!saveNoStock.error && after.stock_quantity === keepStock && after.price === 320, "saving a product without stock keeps the current stock", saveNoStock.error?.message ?? JSON.stringify(after));

    // --- coupons (stage 4) ------------------------------------------------------------
    const cCode = `ZZ-ADM-${tag.toUpperCase()}`;
    const couponPayload = (over = {}) => ({ code: cCode.toLowerCase(), description: "驗證", discount_type: "percentage", discount_value: 10, max_discount_amount: 50, min_subtotal: 0, usage_limit: 3, per_user_limit: 1, starts_at: null, ends_at: null, is_active: true, ...over });
    const custCoupons = await C.client.from("coupons").select("id");
    check(!!custCoupons.error || custCoupons.data.length === 0, "customers read no coupons");
    check(refused(await C.client.rpc("admin_save_coupon", { p_coupon_id: null, p_coupon: couponPayload() })), "customer cannot create coupons");
    const newCoupon = await A.client.rpc("admin_save_coupon", { p_coupon_id: null, p_coupon: couponPayload() });
    check(!newCoupon.error && typeof newCoupon.data === "string", "admin creates a coupon", newCoupon.error?.message);
    const couponId = newCoupon.data;
    const adminCoupons = await A.client.from("coupons").select("code, orders(count)").eq("id", couponId).single();
    check(!adminCoupons.error && adminCoupons.data.code === cCode && adminCoupons.data.orders[0].count === 0, "admin reads it (code upper-cased, 0 orders)", adminCoupons.error?.message);
    check((await A.client.rpc("admin_save_coupon", { p_coupon_id: null, p_coupon: couponPayload() })).error?.message === "MORI_COUPON_CODE_TAKEN", "a taken code raises MORI_COUPON_CODE_TAKEN");
    check((await A.client.rpc("admin_save_coupon", { p_coupon_id: null, p_coupon: couponPayload({ code: `${cCode}-B`, discount_value: 150 }) })).error?.message === "MORI_INVALID_COUPON", "percentage over 100 is rejected");
    const nowIso = new Date().toISOString();
    const activeFilter = await A.client.from("coupons").select("id").eq("is_active", true).or(`starts_at.is.null,starts_at.lte.${nowIso}`).or(`ends_at.is.null,ends_at.gte.${nowIso}`).or(`code.ilike.%${cCode}%,description.ilike.%${cCode}%`);
    check(!activeFilter.error && activeFilter.data.length === 1, "list filters (active + search, as in the admin list) find it", activeFilter.error?.message ?? String(activeFilter.data?.length));
    // a member uses it at checkout
    const used = await C.client.rpc("place_order", { p_items: [{ variant_id: oVariant.id, quantity: 1 }], p_shipping_method: "convenience_store", p_pickup: pickup, p_coupon_code: cCode });
    check(!used.error, "the coupon works at checkout", used.error?.message);
    if (!used.error) await payOrder(used.data.order_id);
    check((await A.client.rpc("admin_save_coupon", { p_coupon_id: couponId, p_coupon: couponPayload({ code: `${cCode}-NEW` }) })).error?.message === "MORI_COUPON_IN_USE", "a used coupon keeps its code");
    check((await A.client.rpc("admin_delete_coupon", { p_coupon_id: couponId })).error?.message === "MORI_COUPON_IN_USE", "a used coupon cannot be deleted");
    const off = await A.client.rpc("admin_save_coupon", { p_coupon_id: couponId, p_coupon: couponPayload({ code: cCode, is_active: false }) });
    const quoteOff = await C.client.rpc("quote_checkout", { p_items: [{ variant_id: oVariant.id, quantity: 1 }], p_shipping_method: "convenience_store", p_coupon_code: cCode });
    check(!off.error && quoteOff.data?.coupon?.error === "MORI_COUPON_INACTIVE", "a deactivated coupon is refused at checkout", off.error?.message ?? JSON.stringify(quoteOff.data?.coupon));
    const spare = await A.client.rpc("admin_save_coupon", { p_coupon_id: null, p_coupon: couponPayload({ code: `${cCode}-S` }) });
    const delSpare = await A.client.rpc("admin_delete_coupon", { p_coupon_id: spare.data });
    check(!spare.error && !delSpare.error, "an unused coupon can be deleted", spare.error?.message ?? delSpare.error?.message);
    couponIds.push(couponId);

    // --- members (stage 4) --------------------------------------------------------------
    check(refused(await C.client.rpc("admin_list_users", {})), "customer cannot list members");
    check(!!(await anon.rpc("admin_list_users", {})).error, "anon cannot list members");
    const list = await A.client.rpc("admin_list_users", { p_query: `adm-customer-${tag}` });
    check(!list.error && list.data.length === 1 && list.data[0].id === C.id && list.data[0].email?.startsWith("adm-customer-") && list.data[0].order_count === 1 && Number(list.data[0].total_spent) === used.data?.total, "admin finds the customer by email; stats count only paid orders", list.error?.message ?? JSON.stringify(list.data?.map((r) => [r.role, r.order_count])));
    check(!list.error && Number(list.data[0]?.total_count) === 1, "the list reports the total count");
    const wild = await A.client.rpc("admin_list_users", { p_query: "%" });
    check(!wild.error && wild.data.length === 0, "search wildcards are matched literally");
    const one = await A.client.rpc("admin_get_user", { p_user_id: C.id });
    check(!one.error && one.data[0]?.role === "customer", "admin reads one member", one.error?.message);
    check(refused(await C.client.rpc("admin_get_user", { p_user_id: A.id })), "customer cannot read members");
    check((await A.client.rpc("admin_set_user_role", { p_user_id: A.id, p_role: "customer" })).error?.message === "MORI_CANNOT_CHANGE_SELF", "an admin cannot change their own role");
    check(refused(await C.client.rpc("admin_set_user_role", { p_user_id: C.id, p_role: "admin" })), "a customer cannot promote themselves");
    const promote = await A.client.rpc("admin_set_user_role", { p_user_id: C.id, p_role: "admin" });
    check(!promote.error && (await C.client.rpc("is_admin")).data === true, "admin promotes the customer (is_admin true at once)", promote.error?.message);
    const demote = await A.client.rpc("admin_set_user_role", { p_user_id: C.id, p_role: "customer" });
    check(!demote.error && (await C.client.rpc("is_admin")).data === false, "admin removes the role again", demote.error?.message);

    // move the product back so the category can be deleted
    await A.client.rpc("admin_save_product", { p_product_id: id, p_product: product({ status: "active" }), p_variants: [{ ...variants[0], id: vA.id, stock_quantity: 4 }] });
    const delCat = await A.client.rpc("admin_delete_category", { p_category_id: catId });
    check(!delCat.error, "an empty category can be deleted", delCat.error?.message);
    check(refused(await C.client.rpc("admin_delete_category", { p_category_id: catId })), "customer cannot delete categories");

    // --- delete ----------------------------------------------------------------------------
    check(refused(await C.client.rpc("admin_delete_product", { p_product_id: id })), "customer cannot delete products");
    const del = await A.client.rpc("admin_delete_product", { p_product_id: id });
    check(!del.error && Array.isArray(del.data) && del.data.includes(path), "admin deletes the product and gets its image paths back", del.error?.message);
    if (!del.error) {
      productIds.delete(id);
      const removed = await A.client.storage.from(BUCKET).remove(del.data);
      check(!removed.error && removed.data.length === 1, "admin removes the image file", removed.error?.message);
      if (!removed.error) files.delete(path);
    }
  } catch (error) {
    failed++;
    console.error(`FAIL  ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    const cleanup = async (label, query) => {
      const { error } = await query;
      if (error) {
        failed++;
        console.error(`FAIL  cleanup ${label}: ${error.message}`);
      }
    };
    if (files.size) await cleanup("files", service.storage.from(BUCKET).remove([...files]));
    if (originalOrder) {
      const restored = originalOrder.filter(Boolean);
      for (const [index, cid] of restored.entries()) await cleanup("category order", service.from("categories").update({ sort_order: index }).eq("id", cid));
    }
    // orders of the temporary users first (order_items restrict deleting products)
    if (users.length) await cleanup("orders", service.from("orders").delete().in("user_id", users));
    // coupons after the orders that reference them
    if (couponIds.length) await cleanup("coupons", service.from("coupons").delete().in("id", couponIds));
    await cleanup("leftover coupons", service.from("coupons").delete().like("code", `ZZ-ADM-${tag.toUpperCase()}%`));
    // Any leftover temporary products (and their files)
    const { data: leftovers } = await service.from("products").select("id").like("slug", `zz-admin-${tag}%`);
    for (const p of leftovers ?? []) productIds.add(p.id);
    for (const pid of productIds) {
      const { data: objects } = await service.storage.from(BUCKET).list(pid);
      if (objects?.length) await cleanup("product files", service.storage.from(BUCKET).remove(objects.map((o) => `${pid}/${o.name}`)));
      await cleanup("product", service.from("products").delete().eq("id", pid));
    }
    // products first (they restrict deleting categories)
    const { data: tempCats } = await service.from("categories").select("id").like("slug", `zz-cat-${tag}%`);
    for (const c of tempCats ?? []) await cleanup("category", service.from("categories").delete().eq("id", c.id));
    for (const uid of users) {
      const { error } = await service.auth.admin.deleteUser(uid);
      if (error) {
        failed++;
        console.error(`FAIL  cleanup user: ${error.message}`);
      }
    }
    console.log(failed === 0 ? "\nAll admin checks passed; temporary users, orders, coupons, products, category and files deleted; category order restored." : `\n${failed} check(s) failed.`);
    process.exitCode = failed === 0 ? 0 : 1;
  }
}
