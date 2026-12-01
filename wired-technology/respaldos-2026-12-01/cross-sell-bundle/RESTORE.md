# Respaldo — paquete de venta cruzada

- Fecha: 2026-12-01
- Commit base: `ef12a99a25852d085d41727f7eee1c58c84accf3`
- Archivos que se modificarán:
  - `app/(store)/productos/[slug]/page.tsx`
  - `components/store/AddToCart.tsx`
  - `CLAUDE.md`

Para recuperar un archivo desde el estado anterior:

```bash
git show ef12a99a25852d085d41727f7eee1c58c84accf3:'wired-newconnection/wired-technology/components/store/AddToCart.tsx'
git show ef12a99a25852d085d41727f7eee1c58c84accf3:'wired-newconnection/wired-technology/app/(store)/productos/[slug]/page.tsx'
```

No se cambian precios, inventario ni políticas. El paquete usa los precios públicos vigentes y el servidor los vuelve a validar al crear el pedido.
