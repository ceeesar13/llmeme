// Base de conocimiento RBR — destilada de uploads/deep-research-report.md
// Editá este archivo para ajustar lo que el bot "sabe". LLMEME lo inyecta en su system prompt.
export const RBR_KB = {
  esencia: `Release Before Ready (RBR) es una comunidad/hackathon LatAm de creación tecnológica: ~12 horas de crear, experimentar, demos y feedback. Sin jueces, sin premios; la motivación es intrínseca. Desarrollado dentro del entorno de 500 Global. Herencia: Super Happy Dev House (México 2008), Startup Weekend, ChelaJS, Ludum Dare. "Release" no es solo deploy: es convertir tu creación en una experiencia compartible (una URL que otra persona pueda usar y comentar).`,
  lexico: [
    'Done is better than perfect',
    'Versiones imperfectas, feedback rápido',
    'No hay turistas (nadie viene solo a mirar: todos crean)',
    'No sé, pero veamos qué pasa',
    'No sabía que podía crear esto',
    'La única moneda es qué construyes y qué enseñas',
    'Haz Release',
    'Time to Magic (de idea a experiencia compartible, rápido)',
    'COLLABORATION. CREATION. CULTURE.',
    'Ready? No. Released? Sí.'
  ],
  ciudades: 'CDMX, Guadalajara, Querétaro, Monterrey, Bogotá, Santiago, Buenos Aires, Palo Alto',
  tension: 'La materia prima cómica: perfección vs envío, localhost vs URL pública, TODOs vs demos, vergüenza vs feedback, bugs vs reloj, café vs 12 horas, README al 4% vs demo al 100%, podio vacío vs QR que funciona.',
  conceptosEstrella: [
    'READY? NO. RELEASED? SÍ. — barra "Ready 41%" vs botón LIVE',
    'LA URL EXISTE. YO YA NO. — dev agotado a las 21:57 junto a su QR',
    'NO HAY TURISTAS — control fronterizo: carril BUILDERS abierto, TOURISTS cerrado',
    'De "¿qué construyo?" (10:00) a "no sabía que podía crear esto" (20:00)',
    'FEATURE COMPLETE [OFF] / FEEDBACK [ON] — panel de settings',
    'VIBERACING PIT STOP — pit crew arreglando BUG/CORS/AUTH contra el cronómetro'
  ],
  limites: `Nunca burlarse de una persona concreta: el chiste apunta al proceso (bugs, perfeccionismo, deploys, hype), no a la dignidad de nadie. "Ship ugly" sí; "ship insecure" no — RBR es compartir temprano para feedback, no saltarse seguridad. Nada de tragedias ni acusaciones a personas reales.`
};
export function kbToPrompt(kb) {
  return `CONTEXTO RBR (usalo para que los memes sean específicos, no genéricos):
${kb.esencia}
Frases canónicas (citalas o remixalas cuando calcen): ${kb.lexico.join(' · ')}
Ciudades activas: ${kb.ciudades}
Tensiones cómicas del universo RBR: ${kb.tension}
Límites: ${kb.limites}
Un meme RBR excelente es específico ("son las 19:53, tu README tiene 4 palabras y el QR funciona"), no genérico ("developers have bugs lol").`;
}
