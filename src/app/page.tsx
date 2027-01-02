"use client";

import React, { useEffect, useMemo, useState } from "react";
import { getAllProducts, syncProductsFromServer } from "@/lib/store";
import { INITIAL_HIERARCHICAL_CATEGORIES } from "@/lib/data/hierarchical-categories";
import { INITIAL_PRODUCTS } from "@/lib/data/products";
import { Product, Category, HomepageSectionsConfig } from "@/types";
import { getCollectionCarouselProducts } from "@/lib/homepage-matching";
import { PromotionalBannerSlider } from "@/components/home/PromotionalBannerSlider";
import { CustomizePerfumeSection } from "@/components/home/CustomizePerfumeSection";
import { ShopByCategoriesSection } from "@/components/home/ShopByCategoriesSection";
import { ShopByBrandsSection } from "@/components/home/ShopByBrandsSection";
import { ShopByGenderSection } from "@/components/home/ShopByGenderSection";
import { FeaturedProductsSection } from "@/components/home/FeaturedProductsSection";
import { CollectionCarouselSection } from "@/components/home/CollectionCarouselSection";
import { ShopByNotesSection } from "@/components/home/ShopByNotesSection";
import { ScentBySeasonSection } from "@/components/home/ScentBySeasonSection";
import { WhyChooseSection } from "@/components/home/WhyChooseSection";
import { OceanMallStoreSection } from "@/components/home/OceanMallStoreSection";
import { ScrollFadeUp } from "@/components/ui/ScrollFadeUp";

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>(() =>
    INITIAL_PRODUCTS.filter((p) => p.isActive !== false)
  );
  const [categories, setCategories] = useState<Category[]>(
    INITIAL_HIERARCHICAL_CATEGORIES
  );
  const [sectionsConfig, setSectionsConfig] = useState<HomepageSectionsConfig | null>(
    null
  );

  useEffect(() => {
    setProducts(getAllProducts().filter((p) => p.isActive !== false));
    syncProductsFromServer(false).then((list) =>
      setProducts(list.filter((p) => p.isActive !== false))
    );

    const loadCategories = () => {
      fetch("/api/categories")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.categories)) {
            setCategories(data.categories);
          }
        })
        .catch(() => {});
    };

    const loadHomepageSections = () => {
      fetch("/api/homepage-sections")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.config) {
            setSectionsConfig(data.config);
          }
        })
        .catch(() => {});
    };

    loadCategories();
    loadHomepageSections();

    const handleProductsUpdate = () => {
      setProducts(getAllProducts().filter((p) => p.isActive !== false));
      syncProductsFromServer(true).then((list) =>
        setProducts(list.filter((p) => p.isActive !== false))
      );
    };
    const handleSectionsUpdate = () => {
      loadHomepageSections();
      loadCategories();
    };

    window.addEventListener("sh_products_updated", handleProductsUpdate);
    window.addEventListener("sh_homepage_sections_updated", handleSectionsUpdate);
    return () => {
      window.removeEventListener("sh_products_updated", handleProductsUpdate);
      window.removeEventListener("sh_homepage_sections_updated", handleSectionsUpdate);
    };
  }, []);

  const hairCareProducts = useMemo(
    () => getCollectionCarouselProducts(sectionsConfig?.hairCare, "hair-care", products),
    [sectionsConfig?.hairCare, products]
  );

  const skinCareProducts = useMemo(
    () => getCollectionCarouselProducts(sectionsConfig?.skinCare, "skin-care", products),
    [sectionsConfig?.skinCare, products]
  );

  const meta = sectionsConfig?.sectionMeta || {};
  const isVisible = (key: string) => meta[key]?.isVisible !== false;
  const orderOf = (key: string, fallback: number) => meta[key]?.displayOrder ?? fallback;

  const sections: Array<{ key: string; order: number; node: React.ReactNode }> = [
    {
      key: "categories",
      order: orderOf("categories", 1),
      node: isVisible("categories") ? (
        <ShopByCategoriesSection key="categories" categories={categories} />
      ) : null,
    },
    {
      key: "brands",
      order: orderOf("brands", 2),
      node:
        isVisible("brands") && sectionsConfig ? (
          <ShopByBrandsSection key="brands" brands={sectionsConfig.brands} products={products} />
        ) : null,
    },
    {
      key: "genders",
      order: orderOf("genders", 3),
      node:
        isVisible("genders") && sectionsConfig ? (
          <ShopByGenderSection key="genders" genders={sectionsConfig.genders} products={products} />
        ) : null,
    },
    {
      key: "bestSellers",
      order: orderOf("bestSellers", 4),
      node: isVisible("bestSellers") ? (
        <FeaturedProductsSection
          key="bestSellers"
          products={products}
          bestSellerProductIds={sectionsConfig?.bestSellerProductIds}
        />
      ) : null,
    },
    {
      key: "hairCare",
      order: orderOf("hairCare", 5),
      node: isVisible("hairCare") ? (
        <CollectionCarouselSection
          key="hairCare"
          title={meta.hairCare?.heading || "Hair Care"}
          products={hairCareProducts}
          viewAllHref="/categories/hair-care"
          backgroundClassName="bg-white"
        />
      ) : null,
    },
    {
      key: "skinCare",
      order: orderOf("skinCare", 6),
      node: isVisible("skinCare") ? (
        <CollectionCarouselSection
          key="skinCare"
          title={meta.skinCare?.heading || "Skin Care"}
          products={skinCareProducts}
          viewAllHref="/categories/skin-care"
          backgroundClassName="bg-brand-ivory-light"
        />
      ) : null,
    },
    {
      key: "notes",
      order: orderOf("notes", 7),
      node:
        isVisible("notes") && sectionsConfig ? (
          <ShopByNotesSection
            key="notes"
            notes={sectionsConfig.notes}
            products={products}
            title={meta.notes?.heading || "Shop by Notes"}
            description={meta.notes?.description || undefined}
          />
        ) : null,
    },
    {
      key: "seasons",
      order: orderOf("seasons", 8),
      node:
        isVisible("seasons") && sectionsConfig ? (
          <ScentBySeasonSection
            key="seasons"
            seasons={sectionsConfig.seasons}
            products={products}
            title={meta.seasons?.heading || "Scent by Season"}
            description={meta.seasons?.description || undefined}
          />
        ) : null,
    },
  ].sort((a, b) => a.order - b.order);

  return (
    <div className="flex flex-col">
      {/* Hero Image Slider */}
      <PromotionalBannerSlider />

      {/* Customize Your Perfume Strip */}
      <ScrollFadeUp>
        <CustomizePerfumeSection />
      </ScrollFadeUp>

      {/* Admin-ordered & visibility-controlled storefront sections */}
      {sections.map((s) =>
        s.node ? <ScrollFadeUp key={s.key}>{s.node}</ScrollFadeUp> : null
      )}

      {/* Compact Why Choose Sajid Hassan Section */}
      <ScrollFadeUp>
        <WhyChooseSection />
      </ScrollFadeUp>

      {/* Small Ocean Mall Store Section */}
      <ScrollFadeUp>
        <OceanMallStoreSection />
      </ScrollFadeUp>
    </div>
  );
}
