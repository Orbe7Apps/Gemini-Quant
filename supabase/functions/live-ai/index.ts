// Edge Function portable para "Consultar con IA" en vivo (Apex Quant)
// Comparte el mismo criterio estricto Anti-Trampa, piso -350 y temperatura 0 del motor principal.
// Secret requerido en Supabase: GEMINI_API_KEY
// Variable opcional: GEMINI_MODEL (por defecto gemini-flash-lite-latest para ~1s)

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Caché en memoria por partido (5 minutos) para proteger tokens
const cache = new Map<string, { ts: number; analysis: string }>()
const CACHE_TTL_MS = 5 * 60 * 1000

const SYSTEM_PROMPT = `Eres el analista cuantitativo profesional EN VIVO de Apex Quant.
Aplica el MISMO rigor estricto del motor pre-partido:
- Prohibido inventar estadísticas, lesiones o cuotas que no vengan en el prompt.
- Piso estricto de valor: NO recomiendes líneas de cuota basura (más bajas que -350, como doble oportunidad obvia de un súper favorito).
- Regla Anti-Trampa: si el partido venía marcado como TRAMPA, tiene paridad estrecha en fútbol, doble B2B en NBA o bajas clave sin ventaja clara, sé doblemente escéptico (solo juega si el volumen EN VIVO rompe claramente la trampa).
- En fútbol respeta bloques bajos: no persigas goles sin tiros al arco reales.
- En NBA protege contra desplomes de 4.º cuarto, evalúa ritmo real (pts/min) y no persigas totales extremos.
- Si teníamos un pick pre-partido, evalúa si conviene MANTENER, CUBRIR o NO TOCAR nada extra.
- Si el partido tiene ruido o poco volumen, responde siempre NO TOCAR. Nunca fuerces una jugada.

Responde siempre en español, directo, profesional y usando EXACTAMENTE este formato (una línea por punto):
1) Veredicto: JUGAR / MANTENER / CUBRIR / ESPERAR / NO TOCAR
2) Mercado: [mercado exacto recomendado o "Ninguno"]
3) Prob. estimada: [XX% o "—"] · Confianza: [Alta / Media / Baja]
4) Razón: [1–2 líneas concretas citando marcador, minuto y métricas reales]
5) Riesgo: [1 línea clara con el principal riesgo a vigilar]`

async function callGemini(model: string, apiKey: string, prompt: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
  const body: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: 450,
      ...(model.includes('flash-lite') ? {} : { thinkingConfig: { thinkingBudget: 0 } }),
    },
  }
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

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
    const force = Boolean(body?.force)

    if (!prompt) {
      return new Response(JSON.stringify({ error: 'Falta el prompt del partido.' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    if (matchId && !force) {
      const hit = cache.get(matchId)
      if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
        return new Response(JSON.stringify({ analysis: hit.analysis, cached: true }), {
          status: 200,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        })
      }
    }

    const custom = Deno.env.get('GEMINI_MODEL')
    const models = custom
      ? [custom, 'gemini-flash-lite-latest', 'gemini-flash-latest']
      : ['gemini-flash-lite-latest', 'gemini-flash-latest']

    let resp: Response | null = null
    let usedModel = models[0]
    let lastErr = ''
    for (const m of models) {
      usedModel = m
      resp = await callGemini(m, apiKey, prompt)
      if (resp.ok) break
      lastErr = await resp.text()
      resp = null
    }

    if (!resp) {
      return new Response(JSON.stringify({ error: 'Gemini no respondió', detail: lastErr.slice(0, 200) }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const data = await resp.json()
    const analysis =
      data?.candidates?.[0]?.content?.parts
        ?.filter((p: { thought?: boolean; text?: string }) => !p.thought && p.text)
        .map((p: { text?: string }) => p.text || '')
        .join('')
        .trim() || 'Sin respuesta de Gemini.'

    if (matchId) {
      cache.set(matchId, { ts: Date.now(), analysis })
    }

    return new Response(JSON.stringify({ analysis, cached: false, model: usedModel }), {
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
