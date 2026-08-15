// Proxy de descarga: fuerza Content-Disposition attachment para las imágenes
// de MemeBuilder (solo ese host, nada de open proxy).
export async function onRequestGet({ request }) {
  const u = new URL(request.url).searchParams.get('u') || '';
  if (!u.startsWith('https://img.memebuilder.ai/')) {
    return new Response('forbidden', { status: 403 });
  }
  const upstream = await fetch(u);
  if (!upstream.ok) return new Response('not found', { status: 404 });
  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') || 'image/png',
      'Content-Disposition': 'attachment; filename="llmeme.png"',
      'Cache-Control': 'public, max-age=31536000',
    },
  });
}
