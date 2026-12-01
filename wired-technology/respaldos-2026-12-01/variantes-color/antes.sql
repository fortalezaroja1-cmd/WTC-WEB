-- Estado verificado antes de crear variantes de color (2026-12-01).
-- Los cuatro productos no tenían variantes ni especificaciones.
-- El stock permanece exclusivamente en Product y no debe duplicarse por color.
-- WT-AL-10:  price 295000, promoPrice NULL, stock 50
-- WT-AL-12:  price 171900, promoPrice NULL, stock 80
-- WT-C7H-10: price 372000, promoPrice NULL, stock 30
-- WT-C7H-12: price 230000, promoPrice NULL, stock 40

-- Reversión de los registros preparados por variantes-color.sql.
DELETE FROM "ProductSpec"
WHERE id IN (
  'spec-al10-colores', 'spec-al12-colores',
  'spec-c7h10-colores', 'spec-c7h12-colores'
);

DELETE FROM "Variant"
WHERE id LIKE 'var-al10-color-%'
   OR id LIKE 'var-al12-color-%'
   OR id LIKE 'var-c7h10-color-%'
   OR id LIKE 'var-c7h12-color-%';

