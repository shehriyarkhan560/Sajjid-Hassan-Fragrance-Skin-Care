"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { CartItem, CustomPerfumeConfig, GiftBundle, Product, ProductVariant, StoreSettings, TesterSet } from "@/types";
import { DEFAULT_STORE_SETTINGS, syncProductsFromServer } from "@/lib/store";

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  addCustomPerfumeToCart: (config: CustomPerfumeConfig) => void;
  addGiftBundleToCart: (bundle: GiftBundle, quantity?: number, giftMessage?: string) => void;
  addTesterSetToCart: (testerSet: TesterSet, quantity?: number) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  subtotal: number;
  shippingFee: number;
  total: number;
  itemCount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = "sh_fragrance_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  useEffect(() => {
    setIsMounted(true);
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      if (stored) {
        setCart(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Cart hydration error:", e);
    }
    syncProductsFromServer();

    const loadSettings = () => {
      fetch("/api/settings", { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data?.success && data.settings) {
            setSettings(data.settings);
          }
        })
        .catch(() => {});
    };
    loadSettings();
    window.addEventListener("sh_settings_updated", loadSettings);
    return () => window.removeEventListener("sh_settings_updated", loadSettings);
  }, []);

  useEffect(() => {
    if (isMounted) {
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      } catch (e) {
        console.error("Cart storage error:", e);
      }
    }
  }, [cart, isMounted]);

  const addToCart = (product: Product, variant?: ProductVariant, quantity = 1) => {
    setCart((prev) => {
      const unitPrice = variant ? variant.price : product.price;
      const itemId = variant ? `${product.id}-${variant.id}` : product.id;

      const existingIndex = prev.findIndex((item) => item.id === itemId);

      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = updated[existingIndex].quantity + quantity;
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
          totalPrice: newQty * unitPrice,
        };
        return updated;
      }

      return [
        ...prev,
        {
          id: itemId,
          productId: product.id,
          product,
          variantId: variant?.id,
          variant,
          quantity,
          unitPrice,
          totalPrice: unitPrice * quantity,
        },
      ];
    });

    setIsCartOpen(true);
  };

  const addCustomPerfumeToCart = (config: CustomPerfumeConfig) => {
    const itemId = `custom-${config.basePerfumeId || "blend"}-${config.fragranceType}-${config.sizeOptionId || config.bottleSize}-${config.oilOptionId || config.oilConcentration}-${config.bottleId || "std"}`
      .replace(/\s+/g, "-")
      .toLowerCase();

    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.id === itemId);

      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = updated[existingIndex].quantity + config.quantity;
        updated[existingIndex] = {
          ...updated[existingIndex],
          customPerfume: config,
          unitPrice: config.pricePerUnit,
          quantity: newQty,
          totalPrice: newQty * config.pricePerUnit,
        };
        return updated;
      }

      return [
        ...prev,
        {
          id: itemId,
          itemType: "custom_perfume",
          isCustomPerfume: true,
          customPerfume: config,
          quantity: config.quantity,
          unitPrice: config.pricePerUnit,
          totalPrice: config.pricePerUnit * config.quantity,
        },
      ];
    });

    setIsCartOpen(true);
  };

  const addGiftBundleToCart = (bundle: GiftBundle, quantity = 1, giftMessage?: string) => {
    const unitPrice = Number(bundle.bundlePrice) + Number(bundle.packagingCharge || 0);
    const itemId = `bundle-${bundle.id}`;

    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.id === itemId);
      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = updated[existingIndex].quantity + quantity;
        updated[existingIndex] = {
          ...updated[existingIndex],
          giftBundle: bundle,
          giftMessage: giftMessage ?? updated[existingIndex].giftMessage,
          unitPrice,
          quantity: newQty,
          totalPrice: newQty * unitPrice,
        };
        return updated;
      }

      return [
        ...prev,
        {
          id: itemId,
          itemType: "gift_bundle",
          giftBundle: bundle,
          giftMessage: giftMessage || bundle.giftMessage,
          quantity,
          unitPrice,
          totalPrice: unitPrice * quantity,
        },
      ];
    });

    setIsCartOpen(true);
  };

  const addTesterSetToCart = (testerSet: TesterSet, quantity = 1) => {
    const unitPrice = Number(testerSet.bundlePrice);
    const itemId = `tester-${testerSet.id}`;

    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.id === itemId);
      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = updated[existingIndex].quantity + quantity;
        updated[existingIndex] = {
          ...updated[existingIndex],
          testerSet,
          unitPrice,
          quantity: newQty,
          totalPrice: newQty * unitPrice,
        };
        return updated;
      }

      return [
        ...prev,
        {
          id: itemId,
          itemType: "tester_set",
          testerSet,
          quantity,
          unitPrice,
          totalPrice: unitPrice * quantity,
        },
      ];
    });

    setIsCartOpen(true);
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          return {
            ...item,
            quantity,
            totalPrice: item.unitPrice * quantity,
          };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const subtotal = cart.reduce((sum, item) => sum + item.totalPrice, 0);

  const shippingFee = subtotal === 0 ? 0 : subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFeeKarachi;
  const total = subtotal + shippingFee;
  const itemCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        addCustomPerfumeToCart,
        addGiftBundleToCart,
        addTesterSetToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        subtotal,
        shippingFee,
        total,
        itemCount,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
