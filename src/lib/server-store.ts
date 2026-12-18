import fs from "fs";
import path from "path";
import { isSupabaseServerConfigured, createServerClient } from "@/lib/supabase/server";
import {
  Order,
  PaymentMethodConfig,
  PaymentDetails,
  PaymentVerificationStatus,
  Coupon,
  StockMovement,
  AbandonedCart,
  WhatsAppTemplate,
  OrderStatus,
  CourierInfo,
} from "@/types";
import { INITIAL_ORDERS } from "./store";
import { INITIAL_PRODUCTS } from "./data/products";
import {
  adjustGiftBundleStock,
  adjustTesterSetStock,
  buildProductsLookupMap,
  evaluateGiftBundleAvailability,
  evaluateTesterSetAvailability,
  getServerGiftBundles,
  getServerTesterSets,
} from "./bundles-store";
import { getServerProductsList, validateAndCalculateCustomPerfumeServer } from "./custom-studio-store";

const DATA_DIR = path.join(process.cwd(), "data");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filename: string, fallback: T): T {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(content) as T;
    }
  } catch (err) {
    console.warn(`Error reading ${filename}:`, err);
  }
  return fallback;
}

function writeJsonFile<T>(filename: string, data: T): void {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`Error writing ${filename}:`, err);
  }
}

// ========================================================
// 1. PAYMENT METHODS STORE
// ========================================================
export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: "pm-cod",
    type: "cod",
    name: "Cash on Delivery (COD)",
    instructions: "Pay in cash upon physical package delivery at your doorstep anywhere across Pakistan.",
    isActive: true,
    displayOrder: 1,
  },
  {
    id: "pm-easypaisa",
    type: "easypaisa",
    name: "EasyPaisa Mobile Wallet",
    accountTitle: "Sajid Hassan",
    accountNumber: "03212378401",
    bankName: "Telenor Microfinance Bank",
    instructions: "Send payment via EasyPaisa to 0321-2378401. Enter your Transaction ID / screenshot during or after checkout.",
    isActive: true,
    displayOrder: 2,
  },
  {
    id: "pm-jazzcash",
    type: "jazzcash",
    name: "JazzCash Mobile Account",
    accountTitle: "Sajid Hassan",
    accountNumber: "03212378401",
    bankName: "Mobilink Microfinance Bank",
    instructions: "Transfer to JazzCash account 0321-2378401. Please keep your SMS Transaction ID handy for verification.",
    isActive: true,
    displayOrder: 3,
  },
  {
    id: "pm-meezan",
    type: "bank",
    name: "Meezan Bank Ltd (Direct Bank Transfer)",
    accountTitle: "SAJID HASSAN LUXURY PERFUMES",
    accountNumber: "0101010928374",
    bankName: "Meezan Bank Ltd",
    iban: "PK92MEZN000101010928374",
    branchName: "Ocean Mall Clifton Branch, Karachi",
    instructions: "Transfer using any online banking app or ATM. Account Title: SAJID HASSAN LUXURY PERFUMES. IBAN: PK92MEZN000101010928374.",
    isActive: true,
    displayOrder: 4,
  },
  {
    id: "pm-gateway-payfast",
    type: "gateway",
    name: "Debit / Credit Card (PayFast Online Gateway)",
    instructions: "Pay securely with Visa, MasterCard, UnionPay, or PayPak through PayFast 3D Secure Pakistan payment gateway.",
    isActive: true,
    displayOrder: 5,
    gatewayConfig: {
      provider: "payfast",
      merchantId: "MERCHANT_SH_2026",
      securedKeyMasked: "******************3421",
      testMode: true,
    },
  },
];

export async function getServerPaymentMethods(): Promise<PaymentMethodConfig[]> {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("payment_methods")
        .select("*")
        .order("display_order", { ascending: true });

      if (!error && data && data.length > 0) {
        return data.map((row: any) => ({
          id: row.id,
          type: row.type,
          name: row.name,
          accountTitle: row.account_title,
          accountNumber: row.account_number,
          bankName: row.bank_name,
          iban: row.iban,
          branchName: row.branch_name,
          instructions: row.instructions,
          isActive: Boolean(row.is_active),
          displayOrder: Number(row.display_order ?? 1),
          gatewayConfig: row.gateway_config || undefined,
        }));
      }
    } catch (e) {
      console.warn("Supabase payment_methods read failed, falling back to local file:", e);
    }
  }

  return readJsonFile<PaymentMethodConfig[]>("payment_methods.json", DEFAULT_PAYMENT_METHODS);
}

export async function saveServerPaymentMethod(method: PaymentMethodConfig): Promise<PaymentMethodConfig[]> {
  const current = await getServerPaymentMethods();
  const existingIdx = current.findIndex((m) => m.id === method.id);
  let updated: PaymentMethodConfig[];

  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = { ...method };
  } else {
    updated = [...current, method];
  }
  updated.sort((a, b) => a.displayOrder - b.displayOrder);
  writeJsonFile("payment_methods.json", updated);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase.from("payment_methods").upsert({
        id: method.id.startsWith("pm-") ? undefined : method.id,
        type: method.type,
        name: method.name,
        account_title: method.accountTitle || null,
        account_number: method.accountNumber || null,
        bank_name: method.bankName || null,
        iban: method.iban || null,
        branch_name: method.branchName || null,
        instructions: method.instructions || null,
        is_active: method.isActive,
        display_order: method.displayOrder,
        gateway_config: method.gatewayConfig || {},
      });
    } catch (e) {
      console.warn("Supabase payment_method upsert note:", e);
    }
  }

  return updated;
}

export async function deleteServerPaymentMethod(methodId: string): Promise<PaymentMethodConfig[]> {
  const current = await getServerPaymentMethods();
  const filtered = current.filter((m) => m.id !== methodId);
  writeJsonFile("payment_methods.json", filtered);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase.from("payment_methods").delete().eq("id", methodId);
    } catch (e) {
      console.warn("Supabase payment_method delete note:", e);
    }
  }

  return filtered;
}

// ========================================================
// 2. ORDERS STORE WITH REAL STATUS HISTORY & INVENTORY SYNC
// ========================================================
export async function getServerOrders(): Promise<Order[]> {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map((row: any) => ({
          id: row.id,
          orderNumber: row.order_number,
          customerName: row.customer_name,
          customerEmail: row.customer_email,
          customerPhone: row.customer_phone,
          customerWhatsapp: row.customer_whatsapp,
          deliveryAddress: row.delivery_address,
          city: row.city,
          orderNotes: row.order_notes,
          paymentMethod: row.payment_method,
          orderStatus: row.order_status,
          paymentStatus: row.payment_status || "Pending",
          paymentDetails: row.payment_details || undefined,
          courierInfo: row.courier_company
            ? {
                company: row.courier_company,
                trackingNumber: row.tracking_number || "",
                trackingUrl: row.tracking_url || "",
              }
            : undefined,
          couponCode: row.coupon_code || undefined,
          discountAmount: row.discount_amount ? Number(row.discount_amount) : 0,
          internalNotes: row.internal_notes || undefined,
          statusHistory: row.status_history || [],
          subtotal: Number(row.subtotal),
          shippingFee: Number(row.shipping_fee),
          totalAmount: Number(row.total_amount),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          items: (row.order_items || []).map((item: any) => ({
            itemType: item.item_type || undefined,
            productId: item.product_id,
            productName: item.product_name,
            variantDetails: item.variant_details,
            customPerfumeDetails: item.custom_perfume_details,
            bundleDetails: item.bundle_details || undefined,
            testerSetDetails: item.tester_set_details || undefined,
            quantity: item.quantity,
            unitPrice: Number(item.unit_price),
            totalPrice: Number(item.total_price),
            imageUrl: item.image_url,
          })),
        }));
      }
    } catch (e) {
      console.warn("Supabase orders read error:", e);
    }
  }

  return readJsonFile<Order[]>("orders.json", INITIAL_ORDERS);
}

export async function saveServerOrder(order: Order): Promise<Order> {
  const orders = await getServerOrders();
  const exists = orders.findIndex((o) => o.id === order.id || o.orderNumber === order.orderNumber);
  let updatedOrders: Order[];

  if (exists >= 0) {
    updatedOrders = [...orders];
    updatedOrders[exists] = { ...order, updatedAt: new Date().toISOString() };
  } else {
    // Server-side validation & pricing verification for new orders
    const [allProducts, allBundles, allTesterSets] = await Promise.all([
      getServerProductsList(),
      getServerGiftBundles({ activeOnly: false }),
      getServerTesterSets({ activeOnly: false }),
    ]);
    const productsMap = buildProductsLookupMap(allProducts);
    let computedSubtotal = 0;

    for (let i = 0; i < (order.items || []).length; i++) {
      const item = order.items[i];
      const qty = Math.max(1, Number(item.quantity || 1));

      if (item.customPerfumeDetails) {
        const res = await validateAndCalculateCustomPerfumeServer({
          ...item.customPerfumeDetails,
          quantity: qty,
        });
        if (!res.valid || !res.sanitizedConfig) {
          throw new Error(res.error || "Invalid custom perfume configuration.");
        }
        item.customPerfumeDetails = res.sanitizedConfig;
        item.itemType = "custom_perfume";
        item.unitPrice = res.unitPrice!;
        item.totalPrice = res.unitPrice! * qty;
      } else if (item.bundleDetails) {
        const bundle = allBundles.find(
          (b) => b.id === item.bundleDetails!.bundleId || b.slug === item.bundleDetails!.bundleId
        );
        if (!bundle) {
          throw new Error(`Gift bundle "${item.bundleDetails.bundleName}" is no longer available.`);
        }
        const stockCheck = evaluateGiftBundleAvailability(bundle, productsMap, qty);
        if (!stockCheck.canPurchase) {
          throw new Error(stockCheck.reason || `Gift bundle "${bundle.name}" is unavailable.`);
        }
        const unitPrice = Number(bundle.bundlePrice) + Number(bundle.packagingCharge || 0);
        item.itemType = "gift_bundle";
        item.unitPrice = unitPrice;
        item.totalPrice = unitPrice * qty;
        item.bundleDetails = {
          ...item.bundleDetails,
          bundleId: bundle.id,
          bundleName: bundle.name,
          category: bundle.category,
          subcategory: bundle.subcategory,
          giftPackagingInfo: bundle.giftPackagingInfo,
          packagingCharge: bundle.packagingCharge,
          originalCombinedPrice: bundle.originalCombinedPrice,
          bundlePrice: bundle.bundlePrice,
          items: bundle.items,
        };
      } else if (item.testerSetDetails) {
        const tset = allTesterSets.find(
          (s) => s.id === item.testerSetDetails!.testerSetId || s.slug === item.testerSetDetails!.testerSetId
        );
        if (!tset) {
          throw new Error(`Tester set "${item.testerSetDetails.testerSetName}" is no longer available.`);
        }
        const stockCheck = evaluateTesterSetAvailability(tset, productsMap, qty);
        if (!stockCheck.canPurchase) {
          throw new Error(stockCheck.reason || `Tester set "${tset.name}" is unavailable.`);
        }
        const unitPrice = Number(tset.bundlePrice);
        item.itemType = "tester_set";
        item.unitPrice = unitPrice;
        item.totalPrice = unitPrice * qty;
        item.testerSetDetails = {
          ...item.testerSetDetails,
          testerSetId: tset.id,
          testerSetName: tset.name,
          collection: tset.collection,
          packagingDetails: tset.packagingDetails,
          totalTesters: tset.testerCount,
          items: tset.items,
        };
      } else if (item.productId) {
        const prod = productsMap.get(item.productId);
        if (prod) {
          if (prod.isActive === false) {
            throw new Error(`Product "${prod.name}" is currently unavailable.`);
          }
          if (prod.stockQuantity < qty) {
            throw new Error(`Insufficient stock for "${prod.name}". Available: ${prod.stockQuantity}`);
          }
          const matchedVariant = item.variantDetails
            ? prod.variants?.find((v) => v.name === item.variantDetails)
            : undefined;
          const authoritativeUnit = matchedVariant ? Number(matchedVariant.price) : Number(prod.price);
          item.itemType = "product";
          item.unitPrice = authoritativeUnit;
          item.totalPrice = authoritativeUnit * qty;
        }
      }

      computedSubtotal += Number(item.totalPrice || 0);
    }

    if (order.items && order.items.length > 0) {
      order.subtotal = computedSubtotal;
      const discount = Math.max(0, Number(order.discountAmount || 0));
      const shipping = Math.max(0, Number(order.shippingFee || 0));
      order.totalAmount = Math.max(0, computedSubtotal - discount + shipping);
    }

    // Initial status history
    if (!order.statusHistory || order.statusHistory.length === 0) {
      order.statusHistory = [
        {
          status: order.orderStatus,
          timestamp: new Date().toISOString(),
          note: `Order placed via ${order.paymentMethod}`,
        },
      ];
    }
    updatedOrders = [order, ...orders];

    // Auto deduct inventory for products, gift bundles (+ included items), and tester sets
    for (const item of order.items) {
      if (item.bundleDetails) {
        await adjustGiftBundleStock(item.bundleDetails.bundleId, -item.quantity);
        for (const bi of item.bundleDetails.items || []) {
          if (bi.productId) {
            await adjustProductStock(
              bi.productId,
              -(bi.quantity * item.quantity),
              "sale",
              `Gift Bundle "${item.bundleDetails.bundleName}" in Order #${order.orderNumber}`,
              order.id
            );
          }
        }
      } else if (item.testerSetDetails) {
        await adjustTesterSetStock(item.testerSetDetails.testerSetId, -item.quantity);
      } else if (item.productId && !item.customPerfumeDetails) {
        await adjustProductStock(
          item.productId,
          -item.quantity,
          "sale",
          `Order #${order.orderNumber} placed by ${order.customerName}`,
          order.id
        );
      }
    }
  }

  writeJsonFile("orders.json", updatedOrders);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data: rpcOrderId, error: rpcErr } = await supabase.rpc("place_order_atomic", {
        p_order_number: order.orderNumber,
        p_user_id: order.customerId || null,
        p_customer_name: order.customerName,
        p_customer_email: order.customerEmail || null,
        p_customer_phone: order.customerPhone,
        p_customer_whatsapp: order.customerWhatsapp || null,
        p_delivery_address: order.deliveryAddress,
        p_city: order.city,
        p_order_notes: order.orderNotes || null,
        p_payment_method: order.paymentMethod,
        p_payment_status: order.paymentStatus || "Pending",
        p_order_status: order.orderStatus,
        p_subtotal: order.subtotal,
        p_shipping_fee: order.shippingFee,
        p_discount_amount: order.discountAmount || 0,
        p_coupon_code: order.couponCode || null,
        p_total_amount: order.totalAmount,
        p_items: (order.items || []).map((it) => ({
          product_id: it.productId || null,
          product_name: it.productName,
          variant_details: it.variantDetails || null,
          custom_perfume_details: it.customPerfumeDetails || null,
          quantity: it.quantity,
          unit_price: it.unitPrice,
          total_price: it.totalPrice,
        })),
        p_transaction_ref: order.paymentDetails?.transactionId || null,
      });

      if (!rpcErr && rpcOrderId) {
        order.id = String(rpcOrderId);
        writeJsonFile("orders.json", updatedOrders);
        return order;
      }

      const { data: orderRow, error } = await supabase
        .from("orders")
        .upsert(
          {
            id: order.id.startsWith("ord-") ? undefined : order.id,
            order_number: order.orderNumber,
            customer_name: order.customerName,
            customer_email: order.customerEmail || null,
            customer_phone: order.customerPhone,
            customer_whatsapp: order.customerWhatsapp || null,
            delivery_address: order.deliveryAddress,
            city: order.city,
            order_notes: order.orderNotes || null,
            payment_method: order.paymentMethod,
            payment_status: order.paymentStatus || "Pending",
            order_status: order.orderStatus,
            subtotal: order.subtotal,
            shipping_fee: order.shippingFee,
            total_amount: order.totalAmount,
            courier_company: order.courierInfo?.company || null,
            tracking_number: order.courierInfo?.trackingNumber || null,
            tracking_url: order.courierInfo?.trackingUrl || null,
            payment_details: order.paymentDetails || {},
            internal_notes: order.internalNotes || null,
            coupon_code: order.couponCode || null,
            discount_amount: order.discountAmount || 0,
            status_history: order.statusHistory || [],
          },
          { onConflict: "order_number" }
        )
        .select()
        .single();

      if (!error && orderRow && order.items) {
        for (const it of order.items) {
          await supabase.from("order_items").insert({
            order_id: orderRow.id,
            item_type: it.itemType || "product",
            product_name: it.productName,
            variant_details: it.variantDetails || null,
            custom_perfume_details: it.customPerfumeDetails || null,
            bundle_details: it.bundleDetails || null,
            tester_set_details: it.testerSetDetails || null,
            quantity: it.quantity,
            unit_price: it.unitPrice,
            total_price: it.totalPrice,
          });
        }
      }
    } catch (e) {
      console.warn("Supabase order upsert note:", e);
    }
  }

  return order;
}

export async function updateServerOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  note?: string,
  updatedBy?: string,
  courierInfo?: CourierInfo
): Promise<Order | null> {
  const orders = await getServerOrders();
  const idx = orders.findIndex((o) => o.id === orderId || o.orderNumber === orderId);
  if (idx === -1) return null;

  const order = orders[idx];
  const oldStatus = order.orderStatus;
  order.orderStatus = newStatus;
  order.updatedAt = new Date().toISOString();

  if (courierInfo) {
    order.courierInfo = courierInfo;
  }

  if (!order.statusHistory) {
    order.statusHistory = [];
  }
  order.statusHistory.push({
    status: newStatus,
    timestamp: new Date().toISOString(),
    note: note || `Status updated from ${oldStatus} to ${newStatus}`,
    updatedBy: updatedBy || "Admin",
  });

  // Check inventory policy: If order is Cancelled or Returned, restore stock!
  if ((newStatus === "Cancelled" || newStatus === "Returned") && oldStatus !== "Cancelled" && oldStatus !== "Returned") {
    const restoreType = newStatus === "Cancelled" ? "cancellation_restore" : "return_restore";
    for (const item of order.items) {
      if (item.bundleDetails) {
        await adjustGiftBundleStock(item.bundleDetails.bundleId, item.quantity);
        for (const bi of item.bundleDetails.items || []) {
          if (bi.productId) {
            await adjustProductStock(
              bi.productId,
              bi.quantity * item.quantity,
              restoreType,
              `Restored bundle stock after Order #${order.orderNumber} ${newStatus.toLowerCase()}`,
              order.id
            );
          }
        }
      } else if (item.testerSetDetails) {
        await adjustTesterSetStock(item.testerSetDetails.testerSetId, item.quantity);
      } else if (item.productId && !item.customPerfumeDetails) {
        await adjustProductStock(
          item.productId,
          item.quantity,
          restoreType,
          `Restored stock after Order #${order.orderNumber} ${newStatus.toLowerCase()}`,
          order.id
        );
      }
    }
  }

  writeJsonFile("orders.json", orders);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase
        .from("orders")
        .update({
          order_status: order.orderStatus,
          courier_company: order.courierInfo?.company || null,
          tracking_number: order.courierInfo?.trackingNumber || null,
          tracking_url: order.courierInfo?.trackingUrl || null,
          status_history: order.statusHistory || [],
          updated_at: order.updatedAt,
        })
        .eq("order_number", order.orderNumber);

      if (order.courierInfo?.company) {
        await supabase.from("shipping_records").upsert(
          {
            order_id: order.id,
            order_number: order.orderNumber,
            courier_company: order.courierInfo.company,
            tracking_number: order.courierInfo.trackingNumber || null,
            tracking_url: order.courierInfo.trackingUrl || null,
            dispatch_date: order.courierInfo.dispatchDate || null,
            estimated_delivery: order.courierInfo.estimatedDelivery || null,
            status_notes: order.courierInfo.statusNotes || null,
            updated_at: order.updatedAt,
          },
          { onConflict: "order_id" }
        );
      }
    } catch (e) {
      console.warn("Supabase order status update warning:", e);
    }
  }

  return order;
}

// ========================================================
// 3. PAYMENT VERIFICATION SYSTEM
// ========================================================
export interface PaymentVerificationRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: string;
  paymentAmount: number;
  transactionId?: string;
  receiptUrl?: string;
  submissionDate: string;
  verificationStatus: PaymentVerificationStatus;
  verifiedAt?: string;
  verifiedBy?: string;
  internalNotes?: string;
}

export async function getServerPaymentVerifications(): Promise<PaymentVerificationRecord[]> {
  return readJsonFile<PaymentVerificationRecord[]>("payment_verifications.json", []);
}

export async function saveServerPaymentVerification(
  rec: PaymentVerificationRecord
): Promise<PaymentVerificationRecord> {
  const records = await getServerPaymentVerifications();
  const idx = records.findIndex((r) => r.id === rec.id || r.orderNumber === rec.orderNumber);
  let updated: PaymentVerificationRecord[];

  if (idx >= 0) {
    updated = [...records];
    updated[idx] = { ...rec };
  } else {
    updated = [rec, ...records];
  }
  writeJsonFile("payment_verifications.json", updated);

  // Sync to associated order
  const orders = await getServerOrders();
  const orderIdx = orders.findIndex((o) => o.id === rec.orderId || o.orderNumber === rec.orderNumber);
  if (orderIdx >= 0) {
    const order = orders[orderIdx];
    order.paymentDetails = {
      ...order.paymentDetails,
      transactionId: rec.transactionId,
      receiptUrl: rec.receiptUrl,
      verificationStatus: rec.verificationStatus,
      verifiedAt: rec.verifiedAt,
      verifiedBy: rec.verifiedBy,
      adminNotes: rec.internalNotes,
    };
    if (rec.verificationStatus === "Verified") {
      order.paymentStatus = "Paid";
      if (order.orderStatus === "Pending" || order.orderStatus === "Payment Verification Pending") {
        order.orderStatus = "Confirmed";
      }
    } else if (rec.verificationStatus === "Rejected") {
      order.paymentStatus = "Failed";
    }
    writeJsonFile("orders.json", orders);
  }

  return rec;
}

// ========================================================
// 4. COUPONS & DISCOUNTS ENGINE
// ========================================================
export const DEFAULT_COUPONS: Coupon[] = [
  {
    id: "cpn-luxury10",
    code: "LUXURY10",
    discountType: "percentage",
    discountValue: 10,
    minOrderValue: 3000,
    maxDiscountLimit: 2000,
    usageLimit: 500,
    usedCount: 14,
    expiryDate: new Date(Date.now() + 90 * 86400000).toISOString(),
    isActive: true,
  },
  {
    id: "cpn-welcome500",
    code: "WELCOME500",
    discountType: "fixed",
    discountValue: 500,
    minOrderValue: 5000,
    usageLimit: 200,
    usedCount: 28,
    expiryDate: new Date(Date.now() + 60 * 86400000).toISOString(),
    isActive: true,
  },
];

export async function getServerCoupons(): Promise<Coupon[]> {
  return readJsonFile<Coupon[]>("coupons.json", DEFAULT_COUPONS);
}

export async function saveServerCoupon(coupon: Coupon): Promise<Coupon[]> {
  const current = await getServerCoupons();
  const idx = current.findIndex((c) => c.id === coupon.id || c.code.toUpperCase() === coupon.code.toUpperCase());
  let updated: Coupon[];
  coupon.code = coupon.code.trim().toUpperCase();

  if (idx >= 0) {
    updated = [...current];
    updated[idx] = { ...coupon };
  } else {
    updated = [coupon, ...current];
  }
  writeJsonFile("coupons.json", updated);
  return updated;
}

export async function deleteServerCoupon(couponId: string): Promise<Coupon[]> {
  const current = await getServerCoupons();
  const filtered = current.filter((c) => c.id !== couponId && c.code !== couponId);
  writeJsonFile("coupons.json", filtered);
  return filtered;
}

export async function validateCouponCode(
  code: string,
  subtotal: number,
  categorySlugs?: string[]
): Promise<{ valid: boolean; message: string; discountAmount: number; coupon?: Coupon }> {
  const coupons = await getServerCoupons();
  const cleanCode = code.trim().toUpperCase();
  const coupon = coupons.find((c) => c.code === cleanCode);

  if (!coupon) {
    return { valid: false, message: `Coupon '${code}' is invalid or does not exist.`, discountAmount: 0 };
  }

  if (!coupon.isActive) {
    return { valid: false, message: `Coupon '${code}' is currently inactive.`, discountAmount: 0 };
  }

  const now = new Date();
  const expiry = new Date(coupon.expiryDate);
  if (now > expiry) {
    return { valid: false, message: `Coupon '${code}' expired on ${expiry.toLocaleDateString()}.`, discountAmount: 0 };
  }

  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, message: `Coupon '${code}' has reached its maximum usage limit.`, discountAmount: 0 };
  }

  if (subtotal < coupon.minOrderValue) {
    return {
      valid: false,
      message: `Minimum order value of PKR ${coupon.minOrderValue.toLocaleString()} required for this coupon.`,
      discountAmount: 0,
    };
  }

  let discount = 0;
  if (coupon.discountType === "percentage") {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscountLimit && discount > coupon.maxDiscountLimit) {
      discount = coupon.maxDiscountLimit;
    }
  } else {
    discount = Math.min(coupon.discountValue, subtotal);
  }

  return {
    valid: true,
    message: `Coupon '${coupon.code}' applied successfully! Saved PKR ${discount.toLocaleString()}.`,
    discountAmount: discount,
    coupon,
  };
}

// ========================================================
// 5. INVENTORY & STOCK MOVEMENT HISTORY
// ========================================================
export async function getServerStockMovements(): Promise<StockMovement[]> {
  return readJsonFile<StockMovement[]>("stock_movements.json", []);
}

export async function adjustProductStock(
  productId: string,
  quantityDelta: number,
  changeType: StockMovement["changeType"],
  reason: string,
  orderId?: string
): Promise<{ success: boolean; newStock: number }> {
  // Read products file or initial
  const products = readJsonFile<any[]>("products.json", INITIAL_PRODUCTS);
  const pIdx = products.findIndex((p) => p.id === productId || p.slug === productId);
  if (pIdx === -1) return { success: false, newStock: 0 };

  const prevStock = Number(products[pIdx].stockQuantity ?? 10);
  const newStock = Math.max(0, prevStock + quantityDelta);
  products[pIdx].stockQuantity = newStock;
  writeJsonFile("products.json", products);

  // Record movement
  const movements = await getServerStockMovements();
  const newMovement: StockMovement = {
    id: `sm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    productId,
    productName: products[pIdx].name,
    changeType,
    quantityDelta,
    previousStock: prevStock,
    newStock,
    reason,
    orderId,
    timestamp: new Date().toISOString(),
  };

  writeJsonFile("stock_movements.json", [newMovement, ...movements]);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const filterCol = /^[0-9a-f-]{36}$/i.test(productId) ? "id" : "slug";
      await supabase
        .from("products")
        .update({ stock_quantity: newStock, updated_at: new Date().toISOString() })
        .eq(filterCol, productId);
    } catch (e) {
      console.warn("Supabase stock update warning:", e);
    }
  }

  return { success: true, newStock };
}

// ========================================================
// 6. ABANDONED CARTS REPOSITORY
// ========================================================
export async function getServerAbandonedCarts(): Promise<AbandonedCart[]> {
  return readJsonFile<AbandonedCart[]>("abandoned_carts.json", []);
}

export async function saveServerAbandonedCart(cart: AbandonedCart): Promise<AbandonedCart[]> {
  const carts = await getServerAbandonedCarts();
  const idx = carts.findIndex((c) => c.id === cart.id);
  let updated: AbandonedCart[];
  if (idx >= 0) {
    updated = [...carts];
    updated[idx] = { ...cart };
  } else {
    updated = [cart, ...carts];
  }
  writeJsonFile("abandoned_carts.json", updated);
  return updated;
}

// ========================================================
// 7. WHATSAPP TEMPLATES
// ========================================================
export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: "wt-received",
    name: "Order Received",
    trigger: "order_received",
    content:
      "Assalam-o-Alaikum {{customer_name}}! Thank you for ordering from SAJID HASSAN FRAGRANCE & SKIN CARE (Ocean Mall, Karachi). Your order #{{order_number}} of PKR {{total_amount}} has been recorded and is being prepared.",
    isActive: true,
  },
  {
    id: "wt-confirmed",
    name: "Order Confirmed",
    trigger: "order_confirmed",
    content:
      "Dear {{customer_name}}, your order #{{order_number}} has been confirmed and routed to our boutique fragrance laboratory for packaging.",
    isActive: true,
  },
  {
    id: "wt-payment",
    name: "Payment Confirmed",
    trigger: "payment_confirmed",
    content:
      "Dear {{customer_name}}, your payment of PKR {{total_amount}} for order #{{order_number}} via {{payment_method}} has been verified successfully. Thank you for your trust!",
    isActive: true,
  },
  {
    id: "wt-dispatched",
    name: "Order Dispatched",
    trigger: "order_dispatched",
    content:
      "Dear {{customer_name}}, your luxury perfume package for order #{{order_number}} has been dispatched via {{courier}}. Tracking Number: {{tracking_number}}. Track live: {{tracking_url}}",
    isActive: true,
  },
  {
    id: "wt-delivered",
    name: "Order Delivered",
    trigger: "order_delivered",
    content:
      "Dear {{customer_name}}, your order #{{order_number}} has been delivered. We hope you enjoy the luxury sillage and longevity! Please review us at https://sajidhassan.pk",
    isActive: true,
  },
  {
    id: "wt-cancelled",
    name: "Order Cancelled",
    trigger: "order_cancelled",
    content:
      "Dear {{customer_name}}, your order #{{order_number}} has been cancelled as requested. For inquiries, reply to this message.",
    isActive: true,
  },
];

export async function getServerWhatsAppTemplates(): Promise<WhatsAppTemplate[]> {
  return readJsonFile<WhatsAppTemplate[]>("whatsapp_templates.json", DEFAULT_WHATSAPP_TEMPLATES);
}

export async function saveServerWhatsAppTemplate(template: WhatsAppTemplate): Promise<WhatsAppTemplate[]> {
  const current = await getServerWhatsAppTemplates();
  const idx = current.findIndex((t) => t.id === template.id || t.trigger === template.trigger);
  let updated: WhatsAppTemplate[];
  if (idx >= 0) {
    updated = [...current];
    updated[idx] = { ...template };
  } else {
    updated = [...current, template];
  }
  writeJsonFile("whatsapp_templates.json", updated);
  return updated;
}
