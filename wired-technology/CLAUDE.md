# Wired Technology — contexto operativo

- Tienda: catálogo público de Wired Technology.
- Moneda: COP.
- Pago principal: Iion Pay, siempre mediante cobro real y confirmación por webhook.
- Medios habilitados actualmente en la cuenta: PSE y transferencia bancaria.
- El código no debe limitar `allowedMethods`; la pasarela decide qué medios mostrar según la cuenta.
- Nunca exponer claves de Iion en cliente, código o repositorio.
- El precio, inventario y total se validan en el servidor antes de crear la orden.
- El envío se calcula según destino, peso y dimensiones reales. Los pedidos a domicilio no pueden pasar al pago hasta tener una tarifa confirmada; recoger en tienda no genera flete.
- El checkout es móvil primero, usa una sola acción principal y conserva WhatsApp únicamente como ayuda.
- No usar testimonios, escasez, descuentos o condiciones que no estén respaldados por datos reales.

## Cambios aplicados

- 2026-11-23: Se reemplazó el headline genérico de inicio por una promesa orientada a resultado y se alinearon subtítulo y CTA con la intención de compra.
- 2026-11-23: La portada adapta el primer pantallazo para campañas de cables, iluminación o accesorios mediante `categoria`, `producto`, `utm_campaign` o `utm_content`.
- 2026-11-23: Se retiró del hero la afirmación general de distribución de marcas para evitar promesas no respaldadas.
- 2026-11-23: El CTA principal ahora indica que abre productos y precios, ocupa todo el ancho en móvil y mantiene el filtro de la campaña al entrar al catálogo.
- 2026-11-30: Se rediseñaron todas las tarjetas de producto con foto protagonista, oferta y ahorro visibles, precio compacto, inventario real y calificación general de tienda basada en ocho opiniones autorizadas. No se atribuyen estrellas o ventas inventadas a productos individuales.
- 2026-11-30: Se rediseñó la ficha individual con galería grande y miniaturas, oferta y ahorro reales, variantes, cantidad, doble acción de pedido, información de envío/pago y opiniones verificadas de la tienda. Se evitó copiar contadores, ventas, envío gratis o escasez sin respaldo.
- 2026-11-30: Se verificó en la vista previa que la ficha carga correctamente y que “Agregar al pedido” actualiza el carrito sin alterar el precio ni el flujo de confirmación.
- 2026-11-30: La portada incorporó una franja verde de confianza y bloques compactos de ofertas destacadas y últimas unidades. La urgencia se basa exclusivamente en inventario real; no se usan contadores ni liquidaciones inventadas.
- 2026-11-30: Se verificó en la vista previa que la franja de confianza, las ofertas compactas, los precios, las estrellas y el inventario limitado cargan correctamente en la portada.
- 2026-11-30: Se corrigió el reintento de pagos iion pay: cada creación usa una clave de idempotencia estable por intento, restablece el pedido a pendiente, incluye una URL HTTPS de retorno y descarta resultados locales rechazados o reembolsados antes de reutilizarlos. La tienda muestra únicamente PSE y transferencia bancaria, que son los medios habilitados actualmente.
- 2026-11-30: El checkout incluye el envío estándar sin costo adicional y ofrece un botón de envío prioritario por $10.000. El recargo se valida en el servidor, se suma al total antes de pagar y marca el pedido con prioridad logística.
- 2026-11-30: Se añadió al catálogo el cable dúplex blanco de aleación en rollo de 100 m con referencias 2x8, 2x10, 2x12, 2x14, 2x16 y 2x18. Los precios públicos corresponden al precio mayorista suministrado más 45 %, con IVA incluido; se preservaron sin cambios los dúplex Centelsa existentes. Como no se suministraron existencias, las variantes quedaron visibles con stock 0 hasta confirmar disponibilidad real.
- 2026-11-30: Se retiró la promesa de envío incluido. Los pedidos a domicilio quedan pendientes de cotización por destino, peso y dimensiones y no abren iion pay hasta que el flete forme parte del total. Se retiraron del editor los campos antiguos de tarifa plana y umbral de envío gratis.
- 2026-11-30: Las seis referencias del dúplex blanco de aleación quedaron habilitadas para pedido como “Disponibles bajo confirmación”. No se cargaron cantidades ficticias: la familia `WT-DUP-AL` no descuenta inventario automático y el pago permanece bloqueado hasta que el equipo confirme la existencia desde el pedido.
- 2026-12-01: Se incorporó la línea New Connection con cable polarizado, oxigenado, timbre, dúplex especial y dúplex económico. Se consolidaron las hojas suministradas sin duplicar referencias idénticas, se aplicó un incremento del 60 % sobre el costo como precio público final, se cargaron cinco unidades por referencia y se evitaron descuentos visuales ficticios para los SKU `WT-NC-*`.
- 2026-12-01: Se reemplazaron los recortes de baja resolución de New Connection por cinco fotografías de catálogo en alta resolución. Las 27 variantes con selector recibieron una imagen identificada por referencia, calibre e hilos; el selector muestra miniatura y previsualización de la variante activa sin modificar precios ni inventario.
- 2026-12-01: Se publicaron imágenes individuales en alta resolución y selector visual para los colores confirmados en las fotografías de Alambre #10, Alambre #12 y Cable 7 Hilos #10/#12. Los SKU con `-COLOR-` comparten el stock del producto padre para impedir que los colores multipliquen o agoten artificialmente el inventario.
- 2026-12-01: Se elaboraron y cargaron tablas técnicas para los 66 productos publicados. La base quedó con 504 especificaciones, cobertura total y sin claves duplicadas. Los datos se limitaron al catálogo, hojas suministradas y fuentes primarias; no se trasladaron ampacidades, tensiones, lúmenes ni certificados a referencias cuya identidad exacta no estuviera demostrada.
- 2026-12-01: La ficha de producto ahora muestra primero cuatro datos técnicos destacados y después la tabla completa, siguiendo la jerarquía visual de la referencia industrial analizada sin copiar afirmaciones ni elementos de confianza no verificables.
- 2026-12-01: Se reemplazó en el hero la fotografía aislada de un rollo por una escena lifestyle de un electricista instalando cable en un tablero residencial. La imagen se optimizó a WebP, conserva al producto y su uso como protagonistas y se adaptó al recorte 4:3 de escritorio y móvil.
- 2026-12-01: La nueva imagen del hero se sirve directamente desde el WebP público porque la cuenta de Vercel devuelve `OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED` para transformaciones nuevas; esto evita que el primer pantallazo muestre una imagen rota sin aumentar de forma importante el peso (152 KB).
- 2026-12-01: Las fichas de Alambre #10, #12 y #14 ahora abren con copy de beneficio, lenguaje de uso y tres razones verificables para elegir la referencia; la descripción técnica queda después como “Ficha rápida”. El texto se limita a calibre, cobre, THHN, rollo de 100 m y colores realmente publicados.
- 2026-12-01: El bloque de compra subió inmediatamente después del título y las estrellas en todas las fichas. En escritorio, “Agregar al pedido” aparece junto al precio sin desplazamiento; en móvil se añadió un CTA fijo de gran tamaño que conserva precio y variante seleccionada y deja visible el acceso a Paula.
- 2026-12-01: Junto al precio se publicaron condiciones verificables de envío, garantía/daños y devoluciones. El texto indica que el flete se incluye en el total antes de pagar, que recoger en tienda no genera flete y que garantías o devoluciones requieren pedido, evidencia y autorización; no se inventaron plazos ni coberturas. Se añadió una página pública de políticas comerciales y acceso desde el pie de página.
- 2026-12-01: Los sellos genéricos de referencia, presentación y confirmación se reemplazaron por señales comerciales de pago seguro, envío claro y gestión de garantía/devoluciones. Los mismos tres sellos aparecen dentro del bloque de compra, inmediatamente debajo del CTA y el precio, con sus condiciones verificables.
