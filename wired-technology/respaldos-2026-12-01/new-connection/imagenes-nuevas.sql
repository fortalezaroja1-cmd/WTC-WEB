-- Ejecutar únicamente después de publicar los archivos *-v2.webp y variants/*.webp.
-- Corrige las cinco imágenes principales y asigna una imagen propia a cada variante.
UPDATE "ProductImage" SET url = '/products/new-connection/cable-polarizado-v2.webp'
WHERE "productId" = 'prod-nc-polarizado';

UPDATE "ProductImage" SET url = '/products/new-connection/cable-oxigenado-v2.webp'
WHERE "productId" = 'prod-nc-oxigenado';

UPDATE "ProductImage" SET url = '/products/new-connection/cable-timbre-v2.webp'
WHERE "productId" = 'prod-nc-timbre';

UPDATE "ProductImage" SET url = '/products/new-connection/cable-duplex-especial-v2.webp'
WHERE "productId" = 'prod-nc-duplex-especial';

UPDATE "ProductImage" SET url = '/products/new-connection/cable-duplex-economico-v2.webp'
WHERE "productId" = 'prod-nc-duplex-economico';

UPDATE "Variant"
SET image = '/products/new-connection/variants/' || lower(sku) || '.webp',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE sku LIKE 'WT-NC-POL-%'
   OR sku LIKE 'WT-NC-OXI-%'
   OR sku LIKE 'WT-NC-DUP-%';

