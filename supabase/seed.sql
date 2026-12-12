-- ========================================================
-- SAJID HASSAN – FRAGRANCE & SKIN CARE SEED DATA
-- ========================================================

-- Insert Initial Categories
INSERT INTO public.categories (id, name, slug, description, image_url, display_order)
VALUES
('c1000000-0000-0000-0000-000000000001', 'Bakhoor & Burners', 'bakhoor-and-burners', 'Traditional electric and luxury burners, Yemeni oud, and Arabic incense.', '/images/products/bakhoor-burner.jpg', 1),
('c1000000-0000-0000-0000-000000000002', 'Imported Perfumes', 'imported-perfumes', 'Exclusive French, Arabic, and designer luxury fragrances.', '/images/products/imported-perfume.jpg', 2),
('c1000000-0000-0000-0000-000000000003', 'Customized Perfumes', 'customized-perfumes', 'Bespoke fragrance blending with custom oil concentrations and elegant bottles.', '/images/products/custom-perfume.jpg', 3),
('c1000000-0000-0000-0000-000000000004', 'Perfume Oils & Attar', 'perfume-oils-and-attar', 'Pure non-alcoholic concentrated perfume oils and royal Arabian attars.', '/images/products/attar-oil.jpg', 4),
('c1000000-0000-0000-0000-000000000005', 'Body Sprays & Deos', 'body-sprays', 'Long-lasting imported men and women daily body sprays.', '/images/products/body-spray.jpg', 5),
('c1000000-0000-0000-0000-000000000006', 'Home Fragrance & Diffusers', 'home-fragrance', 'Reed stick diffusers, room freshener sprays, and aroma humidifiers.', '/images/products/stick-diffuser.jpg', 6),
('c1000000-0000-0000-0000-000000000007', 'Hair Care', 'hair-care', 'Hair color shampoos, nourishing hair oils, serums, and styling sticks.', '/images/products/hair-serum.jpg', 7),
('c1000000-0000-0000-0000-000000000008', 'Skin Care', 'skin-care', 'Whitening face wash, kojic acid soaps, vitamin C serums, and scrubs.', '/images/products/skincare-set.jpg', 8),
('c1000000-0000-0000-0000-000000000009', 'Cosmetics', 'cosmetics', 'High-definition mascaras, waterproof eyeliners, and beauty accessories.', '/images/products/mascara.jpg', 9),
('c1000000-0000-0000-0000-000000000010', 'French Perfumes', 'french-perfumes', 'Sophisticated Parisian florals, citrus notes, and refined elegance.', '/images/products/french-perfume-1.jpg', 10),
('c1000000-0000-0000-0000-000000000011', 'Arabic Perfumes', 'arabic-perfumes', 'Commanding Cambodi oud, royal musk, Taif rose, and Arabian amber.', '/images/products/arabic-perfume-1.jpg', 11)
ON CONFLICT (slug) DO NOTHING;

-- Seed Products (Including French and Arabic Customized Perfume Samples)
INSERT INTO public.products (
    id, name, slug, brand, category, category_slug, subcategory, subcategory_slug,
    short_description, description, price, compare_at_price, discount_percentage,
    custom_perfume_type, is_customizable, image_url, images, stock_quantity, sku,
    is_best_seller, is_new_arrival, is_featured, is_active
) VALUES
-- French Perfumes
(
    'p1000000-0000-0000-0000-000000000001',
    'Élixir De Grasse Eau De Parfum',
    'elixir-de-grasse-eau-de-parfum',
    'Sajid Hassan French Collection',
    'French Perfumes',
    'french-perfumes',
    'French Perfumes',
    'french-perfumes',
    'Luminous Grasse bergamot, velvet centifolia rose, Florentine iris, and Madagascar vanilla.',
    'Handcrafted in our boutique inspired by classical French haute perfumery. Opens with crisp sparkling bergamot from Grasse, unfolding into a romantic heart of Bulgarian rose and iris, cushioned upon a base of rich ambergris and warm bourbon vanilla.',
    6000.00,
    7500.00,
    20.00,
    'French Perfume',
    true,
    '/images/products/french-perfume-1.jpg',
    ARRAY['/images/products/french-perfume-1.jpg', '/images/products/french-perfume.jpg'],
    18,
    'SH-CUST-FR-01',
    true, true, true, true
),
(
    'p1000000-0000-0000-0000-000000000002',
    'Bleu Majesté Parisian Noir',
    'bleu-majeste-parisian-noir',
    'Sajid Hassan French Collection',
    'French Perfumes',
    'french-perfumes',
    'French Perfumes',
    'french-perfumes',
    'Crisp Italian lemon, aromatic French lavender, cedarwood, and smoky ambergris.',
    'A distinguished modern French fragrance offering deep charisma and magnetic sophistication. Vibrant top notes of fresh citrus and crushed mint transition into aromatic lavender and pepper, settling into a long-lasting base of Haitian vetiver and dry amber.',
    6800.00,
    8000.00,
    15.00,
    'French Perfume',
    true,
    '/images/products/french-perfume-2.jpg',
    ARRAY['/images/products/french-perfume-2.jpg', '/images/products/imported-perfume.jpg'],
    14,
    'SH-CUST-FR-02',
    false, true, true, true
),
(
    'p1000000-0000-0000-0000-000000000003',
    'Mon Amour Floral Sublime',
    'mon-amour-floral-sublime',
    'Sajid Hassan French Collection',
    'French Perfumes',
    'french-perfumes',
    'French Perfumes',
    'french-perfumes',
    'Romantic French white florals, juicy lychee, peony petals, and silky cashmere musk.',
    'An intoxicating feminine bouquet evoking the spring blooming gardens of Versailles. Delicate notes of morning peony, sweet lychee, and fresh magnolia rest on a comforting foundation of white musk, creating a radiant and unforgettable scent bubble.',
    4875.00,
    6500.00,
    25.00,
    'French Perfume',
    true,
    '/images/products/french-perfume-3.jpg',
    ARRAY['/images/products/french-perfume-3.jpg', '/images/products/french-perfume.jpg'],
    22,
    'SH-CUST-FR-03',
    true, false, true, true
),
-- Arabic Perfumes
(
    'p1000000-0000-0000-0000-000000000004',
    'Royal Cambodi Oud Sublime',
    'royal-cambodi-oud-sublime',
    'Sajid Hassan Arabic Collection',
    'Arabic Perfumes',
    'arabic-perfumes',
    'Arabic Perfumes',
    'arabic-perfumes',
    'Rare aged Cambodian agarwood, roasted saffron threads, taif rose, and dark golden amber.',
    'A majestic Oriental masterpiece honoring authentic Arabian perfumery traditions. Distilled from vintage wild Cambodi agarwood, rich Kashmiri saffron, and deep damask rose petals, this regal creation radiates authority, warmth, and 24+ hour presence.',
    7600.00,
    9500.00,
    20.00,
    'Arabic Perfume',
    true,
    '/images/products/arabic-perfume-1.jpg',
    ARRAY['/images/products/arabic-perfume-1.jpg', '/images/products/arabic-perfume.jpg'],
    12,
    'SH-CUST-AR-01',
    true, true, true, true
),
(
    'p1000000-0000-0000-0000-000000000005',
    'Miskeen Imperial White Musk',
    'miskeen-imperial-white-musk',
    'Sajid Hassan Arabic Collection',
    'Arabic Perfumes',
    'arabic-perfumes',
    'Arabic Perfumes',
    'arabic-perfumes',
    'Crystalline white musk, lily of the valley, soft powdery accords, and golden amber.',
    'Pure, clean, and celestial. Renowned across the Arabian Gulf as the quintessence of regal elegance. Silky smooth powdery musk with undertones of lotus blossom, gentle vanilla, and crystalline amber that lingers like an invisible silk aura.',
    5950.00,
    7000.00,
    15.00,
    'Arabic Perfume',
    true,
    '/images/products/arabic-perfume-2.jpg',
    ARRAY['/images/products/arabic-perfume-2.jpg', '/images/products/attar-oil.jpg'],
    20,
    'SH-CUST-AR-02',
    true, false, true, true
),
(
    'p1000000-0000-0000-0000-000000000006',
    'Mukhallat Al-Sultan Reserve',
    'mukhallat-al-sultan-reserve',
    'Sajid Hassan Arabic Collection',
    'Arabic Perfumes',
    'arabic-perfumes',
    'Arabic Perfumes',
    'arabic-perfumes',
    'Smoky Hojari frankincense, dark Indonesian patchouli, sweet cardamom, and vintage dehn al oud.',
    'A complex Khaliji blend formulated for royal banquets and high occasions. Notes of sweet green cardamom, Omani frankincense tears, and spiced clove blossom give way to intense dehn al oud and sweet amber resin with commanding sillage.',
    7216.00,
    8800.00,
    18.00,
    'Arabic Perfume',
    true,
    '/images/products/arabic-perfume-3.jpg',
    ARRAY['/images/products/arabic-perfume-3.jpg', '/images/products/oud-bakhoor.jpg'],
    10,
    'SH-CUST-AR-03',
    false, true, true, true
)
ON CONFLICT (slug) DO NOTHING;

-- Insert Store Settings
INSERT INTO public.store_settings (key, value)
VALUES
('general', '{
  "store_name": "SAJID HASSAN – FRAGRANCE & SKIN CARE",
  "tagline": "LUXURY IN EVERY DROP",
  "whatsapp": "923212378401",
  "phone_display": "0321-2378401",
  "address": "Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi, Pakistan",
  "city": "Karachi",
  "currency": "PKR",
  "shipping_fee_karachi": 200,
  "shipping_fee_nationwide": 250,
  "free_shipping_threshold": 5000,
  "business_hours": "Mon - Sun: 11:30 AM - 11:00 PM"
}')
ON CONFLICT (key) DO NOTHING;
