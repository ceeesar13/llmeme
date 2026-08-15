// Contador global de memes servidos (KV)
export async function onRequestGet({ env }) {
  let count = 0;
  try {
    count = parseInt((await env.LLMEME_KV?.get('meme_count')) || '0', 10) || 0;
  } catch {}
  return new Response(JSON.stringify({ count }), {
    headers: { 'Content-Type': 'application/json' },
  });
}
