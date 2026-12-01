-- Respaldo previo al reemplazo de fotografías New Connection.
-- Ejecutar únicamente si se requiere volver a los recortes originales.

update "ProductImage" set url = '/products/new-connection/cable-polarizado.webp' where "productId" = 'prod-nc-polarizado';
update "ProductImage" set url = '/products/new-connection/cable-oxigenado.webp' where "productId" = 'prod-nc-oxigenado';
update "ProductImage" set url = '/products/new-connection/cable-timbre.webp' where "productId" = 'prod-nc-timbre';
update "ProductImage" set url = '/products/new-connection/cable-duplex.webp' where "productId" in ('prod-nc-duplex-especial', 'prod-nc-duplex-economico');

update "Variant" set image = '/products/new-connection/cable-polarizado.webp' where sku like 'WT-NC-POL-%';
update "Variant" set image = '/products/new-connection/cable-oxigenado.webp' where sku like 'WT-NC-OXI-%';
update "Variant" set image = '/products/new-connection/cable-duplex.webp' where sku like 'WT-NC-DUP-%';
