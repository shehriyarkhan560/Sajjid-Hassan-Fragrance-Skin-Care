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
    syncProductsFromServer(true).then((list) =>
      setProducts(list.filter((p) => p.isActive !== false))
    );

    const loadCategories = () => {
      fetch("/api/categories", { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.categories)) {
            setCategories(data.categories);
          }
        })
        .catch(() => {});
    };

    const loadHomepageSections = () => {
      fetch("/api/homepage-sections", { cache: "no-store" })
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

  return (
    <div className="flex flex-col">
      {/* Hero Image Slider */}
      <PromotionalBannerSlider />

      {/* Customize Your Perfume Strip */}
      <CustomizePerfumeSection />

      {/* 1. Shop By Category (Circular horizontal row — untouched) */}
      <ShopByCategoriesSection categories={categories} />

      {/* 2. Shop By Brands */}
      {sectionsConfig && (
        <ShopByBrandsSection brands={sectionsConfig.brands} products={products} />
      )}

      {/* 3. Shop By Gender */}
      {sectionsConfig && (
        <ShopByGenderSection genders={sectionsConfig.genders} products={products} />
      )}

      {/* 4. Our Best Sellers */}
      <FeaturedProductsSection
        products={products}
        bestSellerProductIds={sectionsConfig?.bestSellerProductIds}
      />

      {/* 5. Hair Care (Directly below Our Best Sellers) */}
      <CollectionCarouselSection
        title="Hair Care"
        products={hairCareProducts}
        viewAllHref="/categories/hair-care"
        backgroundClassName="bg-white"
      />

      {/* 6. Skin Care (Directly below Hair Care) */}
      <CollectionCarouselSection
        title="Skin Care"
        products={skinCareProducts}
        viewAllHref="/categories/skin-care"
        backgroundClassName="bg-brand-ivory-light"
      />

      {/* 7. Shop By Notes */}
      {sectionsConfig && (
        <ShopByNotesSection notes={sectionsConfig.notes} products={products} />
      )}

      {/* 8. Scent By Season */}
      {sectionsConfig && (
        <ScentBySeasonSection seasons={sectionsConfig.seasons} products={products} />
      )}

      {/* Compact Why Choose Sajid Hassan Section */}
      <WhyChooseSection />

      {/* Small Ocean Mall Store Section */}
      <OceanMallStoreSection />
    </div>
  );
}
