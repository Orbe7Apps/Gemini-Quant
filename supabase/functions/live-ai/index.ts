// Edge Function portable para "Segunda opinión IA" en vivo (Apex Quant)
// Secret requerido en Supabase: GEMINI_API_KEY
// Variable opcional: GEMINI_MODEL (por defecto gemini-flash-latest)

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Caché en memoria por partido (5 minutos) para proteger tokens
const cache = new Map<string, { ts: number; analysis: string }>()
const CACHE_TTL_MS = 5 * 60 * 1000

const SYSTEM_PROMPT = `Eres el analista cuantitativo EN VIVO de Apex Quant.
Responde siempre en español, directo, corto y práctico (máximo 4 líneas).
Usa exactamente este formato:
1) Veredicto: JUGAR / ESPERAR / NO TOCAR
2) Mercado: [mercado concreto o "Ninguno"]
3) Riesgo: [riesgo principal en 1 línea]
No inventes estadísticas que no estén en el prompt. Si hay poco volumen o ruido, responde NO TOCAR.`

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Método no permitido' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY')
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Falta GEMINI_API_KEY en los secretos de Supabase.' }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  try {
    const body = await req.json()
    const prompt = String(body?.prompt || '').trim()
    const matchId = String(body?.matchId || '').trim()

    if (!prompt) {
      return new Response(JSON.stringify({ error: 'Falta el prompt del partido.' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    if (matchId) {
      const hit = cache.get(matchId)
      if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
        return new Response(JSON.stringify({ analysis: hit.analysis, cached: true }), {
          status: 200,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        })
      }
    }

    const model = Deno.env.get('GEMINI_MODEL') || 'gemini-flash-latest'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: 220,
        },
      }),
    })

    if (!resp.ok) {
      const errTxt = await resp.text()
      return new Response(JSON.stringify({ error: `Gemini HTTP ${resp.status}`, detail: errTxt.slice(0, 200) }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const data = await resp.json()
    const analysis =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('').trim() ||
      'Sin respuesta de Gemini.'

    if (matchId) {
      cache.set(matchId, { ts: Date.now(), analysis })
    }

    return new Response(JSON.stringify({ analysis, cached: false }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String((err as Error)?.message || err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }
})
