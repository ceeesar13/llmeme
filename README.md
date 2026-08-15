# LLMEME_ 🤖🔥

> **El bot que responde TODO con memes.** 100% garantizado, 0% texto plano.

Construido en **~60 minutos** durante la dev racing online de [**Release Before Ready**](https://llmeme.pages.dev) — el hackathon LatAm de 12 horas, 0 premios, 0 jueces, backed by 500 LatAm. CDMX · Querétaro · Palo Alto.

**🌐 Demo:** https://llmeme.pages.dev

![LLMEME en acción](docs/screenshot.png)

*El bot rechazando "escribir tests" en pleno hackathon. Sabe dónde está parado.*

---

## El reto

> *"El reto del día de hoy es crear un chatbot que responda a todo con un meme, emoticón o sticker. Contestar cualquier cosa que no sea un meme te descalifica."*
> — Challenge brief, 60 minutos en el reloj

LLMEME no puede responder texto plano. Si la API se cae, responde un meme de "this is fine". Si no entiende, responde un sticker confundido. Si le insultás, te devuelve un meme. **No hay camino que termine sin meme** — la regla del jurado está cubierta por diseño.

## Cómo funciona

```
Usuario escribe lo que sea
        │
        ▼
  Cloudflare Pages Function  ←── keys solo en el servidor
        │
        ▼
  LLM (Claude / OpenRouter free) ── decide formato + captions
        │                            15 formatos: drake, galaxy brain,
        ▼                            two buttons, this is fine, stonks…
  MemeBuilder.ai ── renderiza la imagen real del meme
        │
        ▼
  Meme card estilo sticker (con cinta adhesiva y todo)
  + botones descargar / compartir + contador global
```

- **El LLM es el cerebro** (idea, humor, formato, captions) — devuelve un JSON estructurado de una línea.
- **MemeBuilder es el motor de render** (template + captions → PNG). Si el render falla o se acaba la cuota, el meme sale como card de emojis: el bot nunca se calla.
- **Memoria de conversación**: los memes siguen el hilo de la charla y hacen callbacks.
- **Base de conocimiento RBR** inyectada al prompt: léxico del hackathon ("done is better than perfect", "no hay turistas"), tensiones cómicas (localhost vs URL pública, README al 4% vs demo al 100%) y límites (el chiste apunta al proceso, nunca a personas).

## Stack

| Capa | Tech |
|---|---|
| Frontend | HTML/CSS/JS vanilla, **cero dependencias**. JetBrains Mono + Anton. Diseño terminal-brutalista. |
| Backend | Cloudflare Pages Functions (serverless) |
| LLM | Claude Sonnet (demo) / OpenRouter **solo modelos `:free`** con guard anti-modelos-pagos en código |
| Render | [MemeBuilder.ai](https://www.memebuilder.ai) — slugs verificados contra su API de templates |
| Estado | Cloudflare KV (contador global de memes servidos) |

## Features

- 🎨 15 formatos de meme con estilos propios por formato
- 🖼️ Render de imagen real con fallback a meme card (nunca falla hacia texto)
- 🧠 Memoria de conversación (últimos 8 turnos)
- 🌍 Contador global de memes servidos (KV)
- ⬇️ Descargar meme (proxy propio, sin líos de CORS)
- ↗️ Compartir nativo (Web Share API / clipboard)
- 🍳 Mensajes de "cooking" rotativos mientras genera
- 🎲 Sugerencias rotativas (pool de 12 prompts del universo hackathon)
- 🛡️ Rate limit por IP + keys jamás expuestas al cliente

## Correr / deployar

Ver [`DEPLOY.md`](DEPLOY.md). Resumen: `wrangler pages deploy .` + dos secrets (`OPENROUTER_API_KEY`, `MEMEBUILDER_API_KEY`). Sin build, sin `node_modules`.

> ⚠️ **Estado post-evento:** las API keys del demo fueron desactivadas/rotadas, así que la demo pública puede responder solo con los memes de fallback. El código queda como registro de lo que se construyó y shippeó en el reto. Para revivirlo: cargar keys propias y redeploy.

## La moraleja

Se construyó, se deployó a URL pública, se demoeó ante jurado y se documentó — todo dentro del espíritu RBR:

**Ready? No. Released? Sí.** 🚀

---

*Hecho durante Release Before Ready — donde la única moneda es qué construyes y qué enseñas.*
