# Demos para prospectos

Worker de Cloudflare aparte de deployuy.com y de la tienda de EMY. Guarda datos y fotos en el bucket R2 `demos-tiendas`.

- `demos.deployuy.com/panel`: panel privado (Cloudflare Access) para crear, editar, renovar y borrar demos.
- `deployuy.com/demo/<nombre>`: link para el prospecto. `next.config.ts` lo trae desde acá.
- Vencen a los 15 días. A los 30 días de vencidas se borran con sus fotos.

`npm run dev` levanta todo en `localhost:3700` sin login. `npm test` corre las pruebas.

Primera publicación: crear el bucket, crear la aplicación de Access para `demos.deployuy.com/panel`, poner su AUD en `ACCESS_AUD` y recién ahí publicar. Con `ACCESS_AUD` vacío el panel queda cerrado.
