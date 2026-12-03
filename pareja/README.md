# pareja

App Android para dos personas: ubicación mutua con consentimiento, salidas, fotos y notas.
Stack: Capacitor (app), Cloudflare Workers + D1 + R2 + Durable Objects (backend).

## Principios de diseño
- Mutua: cada persona ve a la otra y cada una controla solo su propia compartición (`PUT /api/sharing`).
- Visible: la app muestra siempre que está compartiendo (notificación persistente en Android).
- Pausable y revocable en cualquier momento.

## Fase 1 (este directorio: `worker/`)
Registro/login, vinculación por código de un solo uso (48 h), estado de compartición.

```
cd worker && npm install
echo 'JWT_SECRET=algo-largo-y-secreto' > .dev.vars
npm run db:local && npm run dev      # en otra terminal: npm test
```

Los recursos reales de Cloudflare (D1, R2) y el `database_id` de `wrangler.toml` se completan al desplegar.
