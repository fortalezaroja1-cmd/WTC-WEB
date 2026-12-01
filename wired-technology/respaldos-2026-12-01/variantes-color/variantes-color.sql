-- Variantes visuales que comparten el inventario del producto padre.
-- El código identifica esta modalidad por el segmento -COLOR- del SKU.
WITH color_options(product_id, base_sku, color_name, color_slug, image, sort_order) AS (
  VALUES
    ('p-al10', 'WT-AL-10', 'Blanco', 'blanco', '/products/color-variants/rollo-blanco.webp', 1),
    ('p-al10', 'WT-AL-10', 'Rojo', 'rojo', '/products/color-variants/rollo-rojo.webp', 2),
    ('p-al12', 'WT-AL-12', 'Blanco', 'blanco', '/products/color-variants/rollo-blanco.webp', 1),
    ('p-al12', 'WT-AL-12', 'Rojo', 'rojo', '/products/color-variants/rollo-rojo.webp', 2),
    ('p-al12', 'WT-AL-12', 'Negro', 'negro', '/products/color-variants/rollo-negro.webp', 3),
    ('p-al12', 'WT-AL-12', 'Verde', 'verde', '/products/color-variants/rollo-verde.webp', 4),
    ('p-al12', 'WT-AL-12', 'Azul', 'azul', '/products/color-variants/rollo-azul.webp', 5),
    ('p-al12', 'WT-AL-12', 'Amarillo', 'amarillo', '/products/color-variants/rollo-amarillo.webp', 6),
    ('p-c7h10', 'WT-C7H-10', 'Blanco', 'blanco', '/products/color-variants/rollo-blanco.webp', 1),
    ('p-c7h10', 'WT-C7H-10', 'Rojo', 'rojo', '/products/color-variants/rollo-rojo.webp', 2),
    ('p-c7h10', 'WT-C7H-10', 'Negro', 'negro', '/products/color-variants/rollo-negro.webp', 3),
    ('p-c7h10', 'WT-C7H-10', 'Verde', 'verde', '/products/color-variants/rollo-verde.webp', 4),
    ('p-c7h10', 'WT-C7H-10', 'Azul', 'azul', '/products/color-variants/rollo-azul.webp', 5),
    ('p-c7h10', 'WT-C7H-10', 'Amarillo', 'amarillo', '/products/color-variants/rollo-amarillo.webp', 6),
    ('p-c7h12', 'WT-C7H-12', 'Blanco', 'blanco', '/products/color-variants/rollo-blanco.webp', 1),
    ('p-c7h12', 'WT-C7H-12', 'Rojo', 'rojo', '/products/color-variants/rollo-rojo.webp', 2),
    ('p-c7h12', 'WT-C7H-12', 'Negro', 'negro', '/products/color-variants/rollo-negro.webp', 3),
    ('p-c7h12', 'WT-C7H-12', 'Verde', 'verde', '/products/color-variants/rollo-verde.webp', 4),
    ('p-c7h12', 'WT-C7H-12', 'Azul', 'azul', '/products/color-variants/rollo-azul.webp', 5),
    ('p-c7h12', 'WT-C7H-12', 'Amarillo', 'amarillo', '/products/color-variants/rollo-amarillo.webp', 6)
)
INSERT INTO "Variant" (id, name, sku, price, "promoPrice", stock, active, image, "order", "productId", "createdAt", "updatedAt")
SELECT
  lower('var-' || replace(replace(base_sku, 'WT-', ''), '-', '') || '-color-' || color_slug),
  'Color ' || color_name,
  base_sku || '-COLOR-' || upper(color_slug),
  p.price,
  p."promoPrice",
  0,
  true,
  image,
  sort_order,
  p.id,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM color_options c
JOIN "Product" p ON p.id = c.product_id AND p.sku = c.base_sku
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  sku = EXCLUDED.sku,
  price = EXCLUDED.price,
  "promoPrice" = EXCLUDED."promoPrice",
  stock = 0,
  active = EXCLUDED.active,
  image = EXCLUDED.image,
  "order" = EXCLUDED."order",
  "productId" = EXCLUDED."productId",
  "updatedAt" = CURRENT_TIMESTAMP;

INSERT INTO "ProductSpec" (id, key, value, "order", "productId") VALUES
  ('spec-al10-colores', 'Colores disponibles', 'Blanco y rojo', 50, 'p-al10'),
  ('spec-al12-colores', 'Colores disponibles', 'Blanco, rojo, negro, verde, azul y amarillo', 50, 'p-al12'),
  ('spec-c7h10-colores', 'Colores disponibles', 'Blanco, rojo, negro, verde, azul y amarillo', 50, 'p-c7h10'),
  ('spec-c7h12-colores', 'Colores disponibles', 'Blanco, rojo, negro, verde, azul y amarillo', 50, 'p-c7h12')
ON CONFLICT (id) DO UPDATE SET
  key = EXCLUDED.key,
  value = EXCLUDED.value,
  "order" = EXCLUDED."order",
  "productId" = EXCLUDED."productId";

