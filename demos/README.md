# Demos para prospectos

Worker de Cloudflare aparte de deployuy.com y de la tienda de EMY. Guarda datos y fotos en el bucket R2 `demos-tiendas`.

- `demos.deployuy.com/panel`: panel privado (Cloudflare Access) para crear, editar, renovar y borrar demos.
- `deployuy.com/demo/<nombre>`: link para el prospecto. `next.config.ts` lo trae desde acá.
- Vencen a los 15 días. A los 30 días de vencidas se borran con sus fotos.

Los estilos, el código del navegador y las letras están en `public/demo-app` y se publican con deployuy.com.

`npm run dev` levanta el servicio en `localhost:3700` sin login; en otra terminal, `DEMOS_ORIGEN=http://localhost:3700 npm run dev -- -p 3701` en la raíz. `npm test` corre las pruebas.

Primera publicación: crear el bucket, crear la aplicación de Access para `demos.deployuy.com/panel`, poner su AUD en `ACCESS_AUD` y recién ahí publicar. Con `ACCESS_AUD` vacío el panel queda cerrado.

## Bot de Instagram

`src/publicar.js` publica en @deploy.uy lo que aprobás en Publicar (permiso `instagram_content_publish`), y `src/comentarios.js` le escribe un privado a quien comenta TIENDA (permiso `instagram_manage_comments`). Los dos pasan una vez por minuto.

`src/bot.js` recibe los avisos oficiales de Instagram en `/ig`, y `src/cierre.js` decide qué quiere la tienda. La IA solo elige una intención de una lista: lo que se envía sale siempre de `crm/embudo.json`, cada texto una vez por chat. Contesta entre 1 y 5 minutos después, al azar, del último mensaje (reloj `* * * * *`), juntando lo que hayan escrito seguido; si pasaron más de 10 minutos, lo deja para vos. Se calla si escribe una persona, en las charlas anteriores a la conexión y ante cualquier duda. Necesita los secretos `IG_TOKEN`, `IG_APP_SECRET` e `IG_VERIFY`, y se conecta y se prende desde Hoy. Usa la API de Instagram con Unified Login: `IG_APP_SECRET` es la clave secreta de la app de Meta.

## Buscar tiendas para contactar

1. Correr en Apify `apify/instagram-search-scraper` con `searchType: "user"`, los términos en `search` (rubro y ciudad, separados por coma) y un tope de gasto. Cada perfil cuesta US$0,0027 y llega completo, no hace falta leerlo aparte.
2. Bajar el resultado en JSON fuera de este repositorio: tiene datos de tiendas y el repositorio es público.
3. `node herramientas/filtrar-tiendas.mjs perfiles.json --minimo 7000 --ya cuentas.json`, donde `cuentas.json` es la lista de usuarios que ya están en el panel.
4. `--rubros` elige qué buscar (por defecto, ropa y carteras; `todos` incluye joyería, relojes, lentes y perfumería). Revisar a mano `pasan` y `casi`: el filtro no detecta una tienda online que la bio no muestra.

### Fotos de una tienda para su demo

«Nueva demo» pide el usuario de Instagram y trae nombre, logo y fotos de las últimas 12 publicaciones (`src/traer.js`, `apify/instagram-profile-scraper`, US$0,0026 por tienda, tope de 15 por día). Necesita el secreto `APIFY_TOKEN` en el Worker; sin él, el panel avisa y las fotos se suben a mano. Una tienda ya traída no se vuelve a cobrar por dos días.

### Locales sin Instagram ni Apify

`herramientas/buscar-locales.py` lee Overture Maps, una base abierta de comercios, sin clave ni costo. Descarta los que ya tienen web, las cadenas, los que no tienen celular y los que ya están en el panel (`--ya`). No trae seguidores: se confirman en Instagram. La salida no se sube al repo.
