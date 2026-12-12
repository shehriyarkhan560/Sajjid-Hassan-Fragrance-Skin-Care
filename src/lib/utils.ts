import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { CustomPerfumeConfig, Order, Product } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString("en-PK")}`;
}

export const STORE_WHATSAPP_NUMBER = "923212378401";
export const STORE_PHONE_DISPLAY = "0321-2378401";
export const STORE_ADDRESS = "Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi, Pakistan";

export function getWhatsAppBaseUrl(): string {
  return `https://wa.me/${STORE_WHATSAPP_NUMBER}`;
}

export function createWhatsAppChatUrl(message: string): string {
  return `${getWhatsAppBaseUrl()}?text=${encodeURIComponent(message.trim())}`;
}

export function generateProductInquiryMessage(product: Product, selectedVariant?: string): string {
  return `*SAJID HASSAN – PRODUCT INQUIRY*
---------------------------------------
Hello Sajid Hassan Team,
I am interested in purchasing:

*Product:* ${product.name}
*Brand:* ${product.brand}
*Price:* ${formatPrice(product.price)}
${selectedVariant ? `*Selected Size/Option:* ${selectedVariant}\n` : ""}*Link:* https://sajidhassan.pk/products/${product.slug}

Please confirm availability and delivery details to my city. Thank you!`;
}

export function generateCustomPerfumeMessage(config: CustomPerfumeConfig, customerName?: string): string {
  // Build fragrance notes line if available
  const notesLines: string[] = [];
  if (config.basePerfumeBrand) {
    notesLines.push(`*Brand:* ${config.basePerfumeBrand}`);
  }
  if (config.basePerfumeFragranceFamily) {
    notesLines.push(`*Fragrance Family:* ${config.basePerfumeFragranceFamily}`);
  }

  return `*SAJID HASSAN – CUSTOM SIGNATURE PERFUME ORDER*
-------------------------------------------------------
${customerName ? `*Customer:* ${customerName}\n` : ""}${config.basePerfumeName ? `*Selected Perfume:* ${config.basePerfumeName}\n` : ""}${config.perfumeReferenceNumber ? `*Ref #:* ${config.perfumeReferenceNumber}\n` : ""}${notesLines.join("\n")}${notesLines.length > 0 ? "\n" : ""}*Collection:* ${config.fragranceType}
*Oil Concentrate:* ${config.oilQuantityLabel || config.oilConcentration}
*Bottle Design:* ${config.bottleName || "Standard Bottle"}${config.bottleCapacityMl ? ` (${config.bottleCapacityMl} ML Cap.)` : ""}
*Final Size:* ${config.bottleSize}
*Quantity:* ${config.quantity}
*Price per Bottle:* ${formatPrice(config.pricePerUnit)}
*Total Price:* ${formatPrice(config.totalPrice)}

I would like to place an order for this custom fragrance blend. Please let me know how to proceed!`;
}

export function generateOrderWhatsAppMessage(order: Order): string {
  const itemsList = order.items
    .map((item, index) => {
      if (item.customPerfumeDetails) {
        const cp = item.customPerfumeDetails;
        return `${index + 1}. *CUSTOM SIGNATURE PERFUME*
   - Selected Perfume: ${cp.basePerfumeName || "Custom Blend"}
   - Collection: ${cp.fragranceType}
   - Oil: ${cp.oilQuantityLabel || cp.oilConcentration}
   - Bottle: ${cp.bottleName || "Standard"}
   - Final Size: ${cp.bottleSize}
   - Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}`;
      }
      if (item.bundleDetails) {
        const b = item.bundleDetails;
        return `${index + 1}. *GIFT BUNDLE: ${b.bundleName}* (${b.category})
   - Included: ${b.items.map((bi) => `${bi.quantity}× ${bi.productName}`).join(", ")}
   - Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}`;
      }
      if (item.testerSetDetails) {
        const t = item.testerSetDetails;
        return `${index + 1}. *TESTER SET: ${t.testerSetName}* (${t.collection})
   - Testers: ${t.items.map((ti) => `${ti.quantity}× ${ti.productName} (${ti.sizeLabel})`).join(", ")}
   - Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}`;
      }
      return `${index + 1}. *${item.productName}*${item.variantDetails ? ` (${item.variantDetails})` : ""}
   - Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}`;
    })
    .join("\n");

  return `*SAJID HASSAN – ORDER CONFIRMATION #${order.orderNumber}*
=========================================
*Customer Details:*
• Name: ${order.customerName}
• Phone: ${order.customerPhone}
${order.customerWhatsapp ? `• WhatsApp: ${order.customerWhatsapp}\n` : ""}• City: ${order.city}
• Delivery Address: ${order.deliveryAddress}
${order.orderNotes ? `• Notes: ${order.orderNotes}\n` : ""}
*Ordered Items:*
${itemsList}

-----------------------------------------
*Subtotal:* ${formatPrice(order.subtotal)}
*Delivery Charges:* ${formatPrice(order.shippingFee)}
*Grand Total:* ${formatPrice(order.totalAmount)}
*Payment Method:* ${order.paymentMethod}
=========================================
Please confirm and prepare my order. Thank you!`;
}
