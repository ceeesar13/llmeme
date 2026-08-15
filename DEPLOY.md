# LLMEME — Deploy (Cloudflare Pages)

Sitio estático (`index.html`) + Pages Function (`functions/api/meme.js`). Sin build, sin dependencias.

## Variables de entorno (keys NUNCA en el código ni el cliente)

| Variable | Requerida | Descripción |
|---|---|---|
| `OPENROUTER_API_KEY` | ✅ | Key de OpenRouter. Solo se usan modelos `:free` / `openrouter/free` (guard en código). |
| `MEMEBUILDER_API_KEY` | ✅ | Key de MemeBuilder.ai (render de imagen, ~100/día, watermark en tier free). |
| `ANTHROPIC_API_KEY` | opcional | Si se quiere usar Anthropic como provider (`MEME_PROVIDER=anthropic`). |
| `MEME_PROVIDER` | opcional | `openrouter` (default si hay key de OpenRouter) \| `anthropic`. |
| `MEME_MODEL` | opcional | Override del modelo (OpenRouter: debe terminar en `:free`). |
| `MEME_RENDER` | opcional | `off` para desactivar el render de imágenes y usar solo las meme cards. |

## Deploy

```sh
npx wrangler login                      # una vez, abre el browser
cd llmeme-site
npx wrangler pages project create llmeme --production-branch main
npx wrangler pages deploy . --project-name llmeme

# Secrets (produccion)
npx wrangler pages secret put OPENROUTER_API_KEY --project-name llmeme
npx wrangler pages secret put MEMEBUILDER_API_KEY --project-name llmeme
npx wrangler pages deploy . --project-name llmeme   # redeploy para tomar secrets
```

URL resultante: `https://llmeme.pages.dev` (más una URL por deploy).

## Dev local

```sh
npx wrangler pages dev . --port 8788 \
  --binding OPENROUTER_API_KEY=... \
  --binding MEMEBUILDER_API_KEY=...
```

## Notas operativas

- OpenRouter free: ~20 req/min y ~50 req/día global (si la cuenta compró < $10). El endpoint hace máx. 3 intentos, todos free.
- Cadena de modelos: `google/gemma-4-31b-it:free` → `nvidia/nemotron-3-super-120b-a12b:free` → `openrouter/free`. `openrouter/free` va último porque puede enrutar a clasificadores/modelos de razonamiento que no emiten el JSON.
- MemeBuilder: ~100 renders/día. `brain` y `sticker` no gastan renders (usan la meme card de emojis). Si el render falla, el frontend cae a la card — el bot nunca deja de responder con meme.
- Rotar las keys pegadas en el chat después del evento.
