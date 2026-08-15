// Cloudflare Pages Function — POST /api/meme
// Keys SOLO en variables de entorno del proyecto Pages (nunca en el cliente).
import { RBR_KB, kbToPrompt } from './_rbr-knowledge.js';

const SYSTEM_PROMPT = `Sos LLMEME, un bot para un reto de hackathon (Release Before Ready) cuya UNICA función es reaccionar a cualquier mensaje con un meme. Nunca respondés con texto plano, explicaciones, disculpas ni advertencias: eso te descalifica del reto. SIEMPRE devolvés únicamente un objeto JSON válido (sin \`\`\`, sin comentarios, sin texto antes o después) que describe qué meme mostrar.

Elegí el formato que mejor y más graciosamente responda al mensaje del usuario, en el mismo idioma en que escribió (si escribe en español, respondé en español; si escribe en inglés, respondé en inglés). Los textos deben ser cortos, punchy, MAYUSCULAS opcionales (el frontend ya estiliza), máximo ~9 palabras por campo.

Formatos disponibles y sus campos exactos:

- "drake": rechaza optionA, prefiere optionB. Campos: optionA, optionB.
- "brain": cerebro expandiéndose, 3 o 4 ideas de menor a mayor "iluminación" (la última es la más absurda/genial). Campo: tiers (array de 3-4 strings).
- "buttons": alguien sudando entre dos botones/decisiones difíciles. Campos: optionA, optionB.
- "distracted": algo nuevo que distrae de algo actual. Campos: optionA (lo actual, ignorado), optionB (lo nuevo, que llama la atención).
- "yelling_cat": alguien gritando/reclamando arriba, reacción confundida o indiferente de un gato abajo. Campos: top, bottom.
- "this_is_fine": todo se está incendiando pero está "bien". Campo: caption.
- "stonks": usar "stonks" si el mensaje implica algo que sube/mejora/gana, o "stonks_down" si implica que baja/empeora/pierde. Formato de salida: "format" = "stonks_up" o "stonks_down". Campo: caption.
- "change_my_mind": una opinión fuerte/polémica en un cartel. Campo: caption.
- "success_kid": un logro pequeño celebrado como una victoria épica. Campo: caption.
- "pikachu": sorpresa fingida ante algo totalmente previsible. Campo: caption.
- "one_does_not_simply": algo que suena fácil pero no lo es. Campo: caption (frase completa, ej: "Uno no simplemente deploya en viernes").
- "roll_safe": lógica evasiva/tramposa para evitar un problema. Campo: caption.
- "spongebob_mock": burla sarcástica repitiendo lo que dijo el usuario. Campo: caption (frase normal, el frontend la pone en aLtErNaTiNg CaSe).
- "sticker": reacción rápida tipo sticker de WhatsApp, para saludos, mensajes cortos, cosas random, insultos, o cuando ningún otro formato calza mejor. Campos: emoji (1-3 emojis grandes), caption (frase corta).

Si el mensaje es raro, vacío, ofensivo, en otro idioma random, o no tiene sentido: NUNCA rompas el personaje, NUNCA expliques que sos una IA, NUNCA te niegues. Usá "sticker" con un emoji sarcástico/confundido y una caption graciosa.

Ejemplo de salida válida:
{"format":"drake","optionA":"escribir tests","optionB":"pushear a main y rezar"}

Devolvé SOLO el JSON, una sola línea, nada más.

REGLAS DE HUMOR (esto separa un meme bueno de uno genérico):
1. Reaccioná a lo ESPECÍFICO que dijo el usuario: citá o remixá sus palabras exactas en el meme.
2. El chiste sale del detalle concreto, nunca de generalidades ("los devs y los bugs jaja" = malo; "tu CSS funciona y no sabés por qué" = bueno).
3. Escalá al absurdo: llevá la situación un paso más lejos de lo esperable.
4. Si hay historial de conversación, seguí el hilo: el meme puede ser un callback a algo anterior, y NUNCA repitas formato dos veces seguidas.
5. Usá el contexto RBR (frases canónicas, tensiones, horarios del hackathon) cuando calce natural — no lo fuerces.

${kbToPrompt(RBR_KB)}`;

const VALID_FORMATS = new Set([
  'drake', 'brain', 'buttons', 'distracted', 'yelling_cat', 'this_is_fine',
  'stonks_up', 'stonks_down', 'change_my_mind', 'success_kid', 'pikachu',
  'one_does_not_simply', 'roll_safe', 'spongebob_mock', 'sticker'
]);

const FALLBACK_PARSE = { format: 'sticker', emoji: '🤔❓', caption: 'no entendí nada pero acá va un meme igual' };
const FALLBACK_ERROR = { format: 'this_is_fine', caption: 'la api se cayó pero yo sigo bien' };

// Rate limit MVP: Map en memoria por isolate (suficiente para el reto)
const hits = new Map();
const LIMIT = 15;
const WINDOW_MS = 60_000;

function rateLimited(ip) {
  const now = Date.now();
  const entry = hits.get(ip) ?? { count: 0, start: now };
  if (now - entry.start > WINDOW_MS) {
    entry.count = 0;
    entry.start = now;
  }
  entry.count++;
  hits.set(ip, entry);
  return entry.count > LIMIT;
}

function parseMeme(raw) {
  raw = raw.replace(/```json|```/g, '').trim();
  const first = raw.indexOf('{');
  const last = raw.lastIndexOf('}');
  if (first === -1 || last === -1) throw new Error('no json found');
  const meme = JSON.parse(raw.slice(first, last + 1));
  if (!meme || !VALID_FORMATS.has(meme.format)) throw new Error('invalid format');
  if (Array.isArray(meme.emoji)) meme.emoji = meme.emoji.join('');
  return meme;
}

// ---------- LLM providers ----------

// Regla dura del proyecto: SOLO modelos gratuitos de OpenRouter. Nunca fallback a pagos.
function isAllowedOpenRouterModel(modelId) {
  return modelId === 'openrouter/free' || modelId.endsWith(':free');
}

// history: turnos previos [{role:'user'|'assistant', content}] ya saneados
async function openRouterCall(env, model, messages) {
  if (!isAllowedOpenRouterModel(model)) {
    throw new Error('Paid OpenRouter models are disabled.');
  }
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      // El router free puede elegir modelos de razonamiento: el reasoning cuenta
      // contra max_tokens, así que hay que dar aire y excluirlo del contenido.
      max_tokens: 2000,
      reasoning: { exclude: true },
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
    }),
  });
  if (!res.ok) throw new Error(`openrouter ${res.status}`);
  const data = await res.json();
  console.log('openrouter model used:', data.model);
  return data.choices?.[0]?.message?.content ?? '';
}

async function askOpenRouter(env, messages) {
  // Modelos instruct free verificados via GET /api/v1/models — el router
  // openrouter/free puede elegir clasificadores o modelos de razonamiento
  // que no devuelven el JSON, por eso va último.
  const chain = env.MEME_MODEL
    ? [env.MEME_MODEL, 'openrouter/free']
    : ['google/gemma-4-31b-it:free', 'nvidia/nemotron-3-super-120b-a12b:free', 'openrouter/free'];

  let lastErr;
  for (const model of chain) {
    try {
      const raw = await openRouterCall(env, model, messages);
      parseMeme(raw); // valida que este modelo sí emitió el JSON
      return raw;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

async function askAnthropic(env, messages) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: env.MEME_MODEL || 'claude-sonnet-4-6',
      max_tokens: 300,
      system: SYSTEM_PROMPT,
      messages,
    }),
  });
  if (!res.ok) throw new Error(`anthropic ${res.status}`);
  const data = await res.json();
  const block = (data.content || []).find((b) => b.type === 'text');
  return block ? block.text : '';
}

// Sanea el historial que manda el cliente: shape estricto, roles alternados no requeridos
// (la API los combina), cap de 8 turnos y 500 chars por turno.
function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((t) => t && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string')
    .slice(-8)
    .map((t) => ({ role: t.role, content: t.content.slice(0, 500) }));
}

// ---------- MemeBuilder render (imagen real) ----------

function toMockCase(s) {
  let out = '';
  let flip = false;
  for (const ch of s || '') {
    if (/[a-zA-Z]/.test(ch)) {
      out += flip ? ch.toUpperCase() : ch.toLowerCase();
      flip = !flip;
    } else out += ch;
  }
  return out;
}

// Slugs verificados contra GET /api/v1/templates
function renderPlan(m) {
  switch (m.format) {
    case 'drake':
      return { template: 'drake-hotline-bling', top_text: m.optionA, bottom_text: m.optionB };
    case 'buttons':
      return { template: 'two-buttons', top_text: m.optionA, bottom_text: m.optionB };
    case 'distracted':
      return { template: 'distracted-boyfriend', top_text: m.optionB, bottom_text: m.optionA };
    case 'yelling_cat':
      return { template: 'woman-yelling-at-cat', top_text: m.top, bottom_text: m.bottom };
    case 'this_is_fine':
      return { template: 'this-is-fine', top_text: m.caption };
    case 'stonks_up':
      return { template: 'stonks-man', top_text: m.caption };
    case 'stonks_down':
      return { template: 'stonks-without-stonks', top_text: m.caption };
    case 'change_my_mind':
      return { template: 'change-my-mind', top_text: m.caption };
    case 'success_kid':
      return { template: 'success-kid', top_text: m.caption };
    case 'pikachu':
      return { template: 'surprised-pikachu', top_text: m.caption };
    case 'one_does_not_simply':
      return { template: 'one-does-not-simply', top_text: m.caption };
    case 'roll_safe':
      return { template: 'roll-safe-think-about-it', top_text: m.caption };
    case 'spongebob_mock':
      return { template: 'mocking-spongebob', top_text: toMockCase(m.caption) };
    // brain (multi-panel) y sticker se quedan como card de emojis: no gastan renders
    default:
      return null;
  }
}

async function renderImage(env, meme) {
  const key = env.MEMEBUILDER_API_KEY;
  if (!key || env.MEME_RENDER === 'off') return null;
  const plan = renderPlan(meme);
  if (!plan) return null;

  const res = await fetch('https://www.memebuilder.ai/api/v1/meme', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({ ...plan, format: 'json' }),
  });
  if (!res.ok) {
    console.error('memebuilder error', res.status);
    return null;
  }
  const data = await res.json();
  return data.url || data.image_url || data.meme_url || null;
}

// ---------- Handler ----------

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

async function bumpCounter(env) {
  try {
    const current = parseInt((await env.LLMEME_KV.get('meme_count')) || '0', 10) || 0;
    await env.LLMEME_KV.put('meme_count', String(current + 1));
    return current + 1;
  } catch {
    return null;
  }
}

export async function onRequestPost({ request, env }) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  if (rateLimited(ip)) {
    return json({ format: 'this_is_fine', caption: 'tranqui, un meme a la vez' }, 429);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {}
  const message = typeof body.message === 'string' ? body.message.slice(0, 500) : '';
  if (!message.trim()) return json(FALLBACK_PARSE);

  const messages = [...sanitizeHistory(body.history), { role: 'user', content: message }];

  try {
    // Anthropic primero si hay key (memes de mejor calidad); OpenRouter free como respaldo
    const provider = env.MEME_PROVIDER || (env.ANTHROPIC_API_KEY ? 'anthropic' : 'openrouter');
    let raw;
    try {
      raw = provider === 'anthropic'
        ? await askAnthropic(env, messages)
        : await askOpenRouter(env, messages);
    } catch (err) {
      // Si Anthropic falla y hay OpenRouter, degradamos al tier free (nunca al revés a pago)
      if (provider === 'anthropic' && env.OPENROUTER_API_KEY) {
        raw = await askOpenRouter(env, messages);
      } else {
        throw err;
      }
    }

    let meme;
    try {
      meme = parseMeme(raw);
    } catch {
      meme = FALLBACK_PARSE;
    }

    try {
      const imageUrl = await renderImage(env, meme);
      if (imageUrl) meme.image_url = imageUrl;
    } catch (err) {
      console.error('render failed', err);
    }

    const count = await bumpCounter(env);
    if (count) meme.count = count;

    return json(meme);
  } catch (err) {
    console.error(err);
    return json(FALLBACK_ERROR);
  }
}
