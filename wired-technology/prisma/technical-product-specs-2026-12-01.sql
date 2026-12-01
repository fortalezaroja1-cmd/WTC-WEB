-- Fichas técnicas comerciales para el catálogo publicado.
-- Solo incorpora datos confirmados por el catálogo, las hojas del proveedor
-- y, para la familia THHN/THWN-2 original de Centelsa by Nexans, la ficha oficial.
-- No otorga certificaciones ni sustituye el diseño de un profesional electricista.

begin;

create temporary table desired_product_specs (
  product_id text not null,
  spec_key text not null,
  spec_value text not null,
  spec_order integer not null
) on commit drop;

-- Datos de identificación y compra: garantizan una tabla útil en los 66 productos.
insert into desired_product_specs
select p.id, 'Referencia / SKU', p.sku, 90 from "Product" p where p.status = 'PUBLISHED'
union all
select p.id, 'Marca', b.name, 91 from "Product" p join "Brand" b on b.id = p."brandId" where p.status = 'PUBLISHED'
union all
select p.id, 'Presentación de venta', p.unit, 92 from "Product" p where p.status = 'PUBLISHED'
union all
select p.id, 'Categoría', c.name, 93 from "Product" p join "Category" c on c.id = p."categoryId" where p.status = 'PUBLISHED';

-- Resumen de variantes confirmado por el selector de compra.
insert into desired_product_specs
select p.id, 'Variantes disponibles', string_agg(v.name, ' · ' order by v."order", v.name), 80
from "Product" p
join "Variant" v on v."productId" = p.id and v.active = true
where p.status = 'PUBLISHED'
group by p.id;

-- Alambres THHN publicados como cobre y rollo de 100 m.
insert into desired_product_specs values
('p-al10','Calibre','10 AWG',0),('p-al10','Material del conductor','Cobre',1),('p-al10','Tipo de aislamiento','THHN',2),('p-al10','Longitud','100 m',3),('p-al10','Número de conductores','1',4),
('p-al12','Calibre','12 AWG',0),('p-al12','Material del conductor','Cobre',1),('p-al12','Tipo de aislamiento','THHN',2),('p-al12','Longitud','100 m',3),('p-al12','Número de conductores','1',4),
('p-al14','Calibre','14 AWG',0),('p-al14','Material del conductor','Cobre',1),('p-al14','Tipo de aislamiento','THHN',2),('p-al14','Longitud','100 m',3),('p-al14','Número de conductores','1',4),
('p-des12n','Calibre','12 AWG',0),('p-des12n','Material del conductor','Cobre',1),('p-des12n','Construcción','Alambre sólido desnudo',2),('p-des12n','Número de conductores','1',3),('p-des12n','Uso técnico','Puesta a tierra y distribución, sujeto al diseño de la instalación',4);

-- Cable flexible de siete hilos.
insert into desired_product_specs values
('p-c7h8','Calibre','8 AWG',0),('p-c7h8','Material del conductor','Cobre',1),('p-c7h8','Construcción del conductor','7 hilos',2),('p-c7h8','Longitud','100 m',3),
('p-c7h10','Calibre','10 AWG',0),('p-c7h10','Material del conductor','Cobre',1),('p-c7h10','Construcción del conductor','7 hilos',2),('p-c7h10','Longitud','100 m',3),
('p-c7h12','Calibre','12 AWG',0),('p-c7h12','Material del conductor','Cobre',1),('p-c7h12','Construcción del conductor','7 hilos',2),('p-c7h12','Longitud','100 m',3);

-- Dúplex de cobre publicados en el catálogo.
insert into desired_product_specs values
('p-dup2x10','Configuración','2 x 10 AWG',0),('p-dup2x10','Número de conductores','2 en paralelo',1),('p-dup2x10','Longitud','100 m',2),('p-dup2x10','Tipo','Cable dúplex',3),
('p-dup2x12','Configuración','2 x 12 AWG',0),('p-dup2x12','Número de conductores','2 en paralelo',1),('p-dup2x12','Longitud','100 m',2),('p-dup2x12','Tipo','Cable dúplex',3),
('p-dup2x14','Configuración','2 x 14 AWG',0),('p-dup2x14','Número de conductores','2 en paralelo',1),('p-dup2x14','Longitud','100 m',2),('p-dup2x14','Tipo','Cable dúplex',3),
('p-duplex-aleacion','Longitud','100 m',4),('p-duplex-aleacion','Color','Blanco',5),
('prod-nc-duplex-especial','Número de conductores','2 en paralelo',4),('prod-nc-duplex-especial','Color','Blanco',5),
('prod-nc-duplex-economico','Número de conductores','2 en paralelo',4),('prod-nc-duplex-economico','Color','Blanco',5),
('prod-nc-polarizado','Número de conductores','2 en paralelo',4),('prod-nc-oxigenado','Referencias','16 y 18',3),
('prod-nc-timbre','Tipo','Cable para timbre',0),('prod-nc-timbre','Presentación física','Rollo',4);

-- Cable serie vendido por metro.
insert into desired_product_specs values
('p-ser2x10','Configuración','2 x 10 AWG',0),('p-ser2x10','Número de conductores','2',1),('p-ser2x10','Tipo','Dúplex',2),
('p-ser2x12','Configuración','2 x 12 AWG',0),('p-ser2x12','Número de conductores','2',1),('p-ser2x12','Tipo','Dúplex',2),
('p-ser2x14','Configuración','2 x 14 AWG',0),('p-ser2x14','Número de conductores','2',1),('p-ser2x14','Tipo','Dúplex',2),
('p-ser2x16','Configuración','2 x 16 AWG',0),('p-ser2x16','Número de conductores','2',1),('p-ser2x16','Tipo','Dúplex',2),
('p-ser3x10','Configuración','3 x 10 AWG',0),('p-ser3x10','Número de conductores','3',1),('p-ser3x10','Tipo','Tríplex',2),
('p-ser3x12','Configuración','3 x 12 AWG',0),('p-ser3x12','Número de conductores','3',1),('p-ser3x12','Tipo','Tríplex',2),
('p-ser3x14','Configuración','3 x 14 AWG',0),('p-ser3x14','Número de conductores','3',1),('p-ser3x14','Tipo','Tríplex',2),
('p-ser3x16','Configuración','3 x 16 AWG',0),('p-ser3x16','Número de conductores','3',1),('p-ser3x16','Tipo','Tríplex',2);

-- Protecciones, distribución y medición.
insert into desired_product_specs values
('p-brk15','Corriente nominal','15 A',0),('p-brk15','Tipo de protección','Termomagnética',1),('p-brk15','Sistema','Monofásico',2),
('p-brk20','Corriente nominal','20 A',0),('p-brk20','Tipo de protección','Termomagnética',1),('p-brk20','Sistema','Monofásico',2),
('p-brk30','Corriente nominal','30 A',0),('p-brk30','Tipo de protección','Termomagnética',1),('p-brk30','Sistema','Monofásico',2),
('p-brk40','Corriente nominal','40 A',0),('p-brk40','Tipo de protección','Termomagnética',1),('p-brk40','Sistema','Monofásico',2),
('p-brk50','Corriente nominal','50 A',0),('p-brk50','Tipo de protección','Termomagnética',1),('p-brk50','Sistema','Monofásico',2),
('p-tab2c','Capacidad','2 circuitos',0),('p-tab2c','Tipo','Tablero de distribución',1),
('p-tab4c','Capacidad','4 circuitos',0),('p-tab4c','Tipo','Tablero de distribución',1),
('p-tab6c','Capacidad','6 circuitos',0),('p-tab6c','Tipo','Tablero de distribución',1),
('p-tab8c','Capacidad','8 circuitos',0),('p-tab8c','Tipo','Tablero de distribución',1),
('p-medidor','Sistema','Monofásico',0),('p-medidor','Función','Medición de energía eléctrica',1);

-- Canalización, conexión y mecanismos.
insert into desired_product_specs values
('p-caja2x4','Dimensiones nominales','2 x 4 pulgadas',0),('p-caja2x4','Material','PVC',1),('p-caja2x4','Instalación','Para empotrar',2),
('p-caja4x4','Dimensiones nominales','4 x 4 pulgadas',0),('p-caja4x4','Material','PVC',1),('p-caja4x4','Instalación','Para empotrar',2),
('p-cajaoc','Forma','Octagonal',0),('p-cajaoc','Material','PVC',1),
('p-curva12','Diámetro nominal','1/2 pulgada',0),('p-curva12','Material','PVC',1),
('p-curva34','Diámetro nominal','3/4 pulgada',0),('p-curva34','Material','PVC',1),
('p-capuch','Tipo','Conector tipo capuchón',0),('p-capuch','Color','Rojo',1),('p-capuch','Contenido','100 unidades',2),
('p-cintaisl','Tipo','Cinta aislante eléctrica',0),
('p-inter1','Número de controles','1',0),('p-inter1','Configuración','Sencillo',1),
('p-inter2','Número de controles','2',0),('p-inter2','Configuración','Doble',1),
('p-inter3','Número de controles','3',0),('p-inter3','Configuración','Triple',1),
('p-tomadb','Configuración','Tomacorriente doble',0),('p-tomadb','Polarización','Polarizado',1),
('p-tomaint','Configuración','Tomacorriente + interruptor',0),('p-tomaint','Funciones','Toma de energía y control de iluminación',1),
('p-ext-dup','Tipo','Extensión dúplex',3),('p-ext-dup','Clavija','Plana',4),
('p-ext-enc','Tipo','Extensión encauchetada',3),('p-ext-enc','Clavija','Plana',4),
('p-multi','Tipo','Multitoma',2);

-- Iluminación: solo potencia, montaje, base y color declarados en el catálogo.
insert into desired_product_specs values
('p-bomb9w','Potencia','9 W',0),('p-bomb9w','Base','E27',1),('p-bomb9w','Tecnología','LED',2),('p-bomb9w','Color de luz','Blanca',3),
('p-bomb20w','Potencia','20 W',0),('p-bomb20w','Base','E27',1),('p-bomb20w','Tecnología','LED',2),('p-bomb20w','Color de luz','Blanca',3),
('p-bomb30w','Potencia','30 W',0),('p-bomb30w','Base','E27',1),('p-bomb30w','Tecnología','LED',2),('p-bomb30w','Color de luz','Blanca',3),
('p-bomb40w','Potencia','40 W',0),('p-bomb40w','Base','E27',1),('p-bomb40w','Tecnología','LED',2),('p-bomb40w','Color de luz','Blanca',3),
('p-bomb50w','Potencia','50 W',0),('p-bomb50w','Base','E27',1),('p-bomb50w','Tecnología','LED',2),
('p-pan3w','Potencia','3 W',0),('p-pan3w','Montaje','Incrustar',1),('p-pan3w','Tecnología','LED',2),('p-pan3w','Color de luz','Blanca',3),
('p-pan6w','Potencia','6 W',0),('p-pan6w','Montaje','Incrustar',1),('p-pan6w','Tecnología','LED',2),('p-pan6w','Color de luz','Blanca',3),
('p-pan9w','Potencia','9 W',0),('p-pan9w','Montaje','Incrustar',1),('p-pan9w','Tecnología','LED',2),('p-pan9w','Color de luz','Blanca',3),
('p-pan12w','Potencia','12 W',0),('p-pan12w','Montaje','Incrustar',1),('p-pan12w','Tecnología','LED',2),('p-pan12w','Color de luz','Blanca',3),
('p-pan18w','Potencia','18 W',0),('p-pan18w','Montaje','Incrustar',1),('p-pan18w','Tecnología','LED',2),('p-pan18w','Color de luz','Blanca',3),
('p-pan24w','Potencia','24 W',0),('p-pan24w','Montaje','Incrustar',1),('p-pan24w','Tecnología','LED',2),('p-pan24w','Color de luz','Blanca',3),
('p-pans6w','Potencia','6 W',0),('p-pans6w','Montaje','Sobreponer',1),('p-pans6w','Tecnología','LED',2),('p-pans6w','Color de luz','Blanca',3),
('p-pans12w','Potencia','12 W',0),('p-pans12w','Montaje','Sobreponer',1),('p-pans12w','Tecnología','LED',2),('p-pans12w','Color de luz','Blanca',3),
('p-pans18w','Potencia','18 W',0),('p-pans18w','Montaje','Sobreponer',1),('p-pans18w','Tecnología','LED',2),('p-pans18w','Color de luz','Blanca',3),
('p-pans24w','Potencia','24 W',0),('p-pans24w','Montaje','Sobreponer',1),('p-pans24w','Tecnología','LED',2),('p-pans24w','Color de luz','Blanca',3),
('p-plafpol','Tipo','Plafón / roceta',0),('p-plafpol','Material','Policarbonato',1),
('p-plafe27','Tipo','Plafón / roceta',0),('p-plafe27','Base compatible','E27',1),('p-plafe27','Fijación','Tornillo',2);

-- Inserción no destructiva: conserva la información ya publicada y agrega solo claves faltantes.
insert into "ProductSpec" (id, key, value, "order", "productId")
select 'tech-' || md5(d.product_id || '|' || d.spec_key), d.spec_key, d.spec_value, d.spec_order, d.product_id
from desired_product_specs d
join "Product" p on p.id = d.product_id and p.status = 'PUBLISHED'
where not exists (
  select 1 from "ProductSpec" ps
  where ps."productId" = d.product_id and lower(ps.key) = lower(d.spec_key)
);

commit;
