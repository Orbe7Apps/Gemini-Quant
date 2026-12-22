# Contexto del Proyecto — Gemini Quant

**Actualizado:** 22 dic 2026  
**Repositorio:** `Orbe7Apps/Gemini-Quant` (público, rama `main`)  
**App publicada:** https://orbe7apps.github.io/Gemini-Quant/  
**Dueño:** Guillermo (Maracaibo, Venezuela). Responder siempre en **español**, directo, corto y práctico.

---

## 1. Qué es Gemini Quant

Aplicación web de análisis cuantitativo deportivo (React + Vite + Tailwind CSS v4 + Recharts + Lucide), publicada en GitHub Pages (`base: './'`) y optimizada para celular (referencia: **iPhone 14 · 390×844**).

- **Diseño HUD:** fondo `#07131F` con cuadrícula cian sutil, logo prisma hexagonal facetado, cabeceras sólidas por color (`Doble Segura` cian, `Combinada 1` verde, `Combinada 2` ámbar, `No Tocar · Trampa` rosa, `Parley Soñador` morado).
- **Navegación móvil:** `MobileNav.jsx` (barra inferior fija con `Cartelera`, `Fútbol`, `NBA`, `Soñador` y `+ Más` que abre un Bottom Sheet con las otras 5 pestañas). En escritorio, barra horizontal superior centrada.
- **9 pestañas:** `Cartelera (VET)`, `Fútbol Europeo`, `NBA (Basket)`, `Parley Soñador`, `Resultados`, `Banca / +EV`, `Calibración`, `Siglas`, `Agenda`.
- **Safe-area y PWA:** `index.html` tiene `viewport-fit=cover` + `maximum-scale=1.0, user-scalable=no` (sin zoom por doble toque), `public/icon.svg`, `public/manifest.webmanifest` y `pt-[env(safe-area-inset-top)]` en `Header.jsx` para no taparse con el notch / Dynamic Island del iPhone.
- **Escudos de equipos:** `TeamBadge.jsx` muestra los logos oficiales de ESPN **sin círculos**, con `loading="eager"` y `decoding="sync"` (para evitar que Safari iOS los oculte al hacer scroll en el modal).

---

## 2. Reglas de negocio y análisis (Manual Maestro)

- **Alcance fútbol:** exclusivamente ligas, copas y supercopas **europeas**. Cero fútbol de América.
- **LVBP:** no existe en la API gratuita de ESPN (sin fuente gratuita integrada todavía).
- **Coherencia estricta:** ningún partido marcado como `trampa` o ya iniciado (`estado !== 'pre-partido'`) puede aparecer en `Doble Segura`, `Combinada 1`, `Combinada 2`, `Parley Soñador` ni `Parley Soñador Combinado`.
- **Veto al `-1.5` en fútbol:** preferir `Gana + Más de 1.5 goles`, `1X`, `X2`, `DNB`, `Más de 1.5 goles` o `BTTS` (solo con referentes ofensivos disponibles).
- **NBA:** detectar `B2B` real consultando el scoreboard de ayer en ESPN; si `|spread| > 9.5` o hay riesgo de *garbage time* / `B2B`, priorizar líneas `1H`.
- **Rotación estimada (`rotacion`):** no se esperan onces oficiales de última hora para no mover los parleys. En su lugar, `scripts/actualizar_jornada.mjs` clasifica `tipoCompeticion` (`liga`, `copa`, `europeo`, `nba`), calcula días de descanso desde el último juego y etiqueta `riesgoRotacion` (copas nacionales, torneos UEFA con `<=3d` de descanso, doble competición, `B2B`, 3+ juegos en 4 días).
- **Autocorrección (`leccionesPrevias`):** `auditarPendientes()` corre **antes** de llamar a Gemini. Las últimas 5 auditorías (`ajuste`) y los mercados con `<60%` de acierto se pasan como `leccionesPrevias` al prompt diario.
- **Parley Combinado (Alto Riesgo / SGP):** sección aparte debajo del **Parley Soñador** (`parleySonadorCombinado`), con tope sugerido `0.10 U`, aviso visible de riesgo aumentado, y **6 a 10 selecciones** permitiendo 2+ jugadas correlacionadas dentro del mismo partido (cero partidos `trampa`).
- **Bankroll editable:** guardado en `localStorage` (`gemini_quant_bankroll_v1`, base `14500 Bs`, `1 U = 1%`). Modo de exposición: `dividida` (`3.50 U`) o `unico` (`3.25 U`).

---

## 3. Automatización y fuentes gratuitas

Todo corre **100% gratis** (sin tarjeta ni `googleSearch` grounding, que devuelve `429` en free tier):

- **Datos deportivos:** API pública de ESPN (`site.api.espn.com`), sin API key:
  - Scoreboard (`?dates=YYYYMMDD`) para cartelera, marcadores y actualización en vivo cada **60 segundos** desde el navegador (`CarteleraTab.jsx`).
  - Summary (`?event={id}`) para récords, splits local/visita, tabla, forma, últimos 5 (con competición y días de descanso), líderes, bajas (`injuries`), líneas DraftKings (`pickcenter`) y `predictor`.
  - **Competencias europeas incluidas (PR #2):** Premier, LaLiga, Serie A, Bundesliga, Ligue 1, Primeira Liga, Champions, Europa, Conference, FA Cup, Copa del Rey, `ita.coppa_italia`, `ita.super_cup`, `eng.league_cup`, `eng.charity`, `esp.super_cup`, `ger.dfb_pokal`, `ger.super_cup`, `fra.coupe_de_france`, `fra.super_cup`, `por.taca.portugal`, `uefa.super_cup` + NBA. (`por.super_cup` dio HTTP 400 y se omitió.)
- **IA:** Gemini API (`GEMINI_API_KEY` en GitHub Secrets; modelo por defecto `gemini-3.5-flash-lite` con fallback automático a `gemini-flash-lite-latest` → `gemini-flash-latest` y reintentos en `503`/`500`). **Nunca** imprimir ni commitear claves.
- **Horarios automáticos (`.github/workflows/actualizar-quant.yml`, hora VET / UTC-4):**
  - **7:00 AM VET** (`0 11 * * *`) — Estudio inicial, auditoría y cartelera oficial.
  - **12:00 PM VET** (`0 16 * * *`) — Revisión previa Fútbol Europeo (rotación, bajas y líneas).
  - **4:30 PM VET** (`30 20 * * *`) — Parte médico vespertino NBA.
  - **9:00 PM VET** (`0 1 * * *`) — Auditoría post-jornada y calibración.
- **Publicación (PR #1):** `actualizar-quant.yml` usa `concurrency`, `git pull --rebase origin main` (hasta 3 reintentos) y un job `publicar-pages` que llama a `deploy-pages.yml` vía `workflow_call` con el `ref` recién subido (evita que los pushes con `GITHUB_TOKEN` omitan el deploy).

---

## 4. Archivos clave

- `scripts/actualizar_jornada.mjs` — descarga ESPN, calcula `B2B` y `rotacion`, audita antes de analizar, llama a Gemini y genera `public/data/jornada.json`.
- `scripts/auditar_jornada.mjs` — guarda snapshots en `public/data/historial_boletos.json` (máx. 30 días) y audita jornadas cerradas.
- `src/App.jsx` — estado global, navegación, scroll al inicio al cambiar de pestaña.
- `src/components/Header.jsx` — logo, bankroll editable, `1 U`, recarga y `safe-area-inset-top`.
- `src/components/MobileNav.jsx` — barra inferior móvil y menú `+ Más`.
- `src/components/TicketSection.jsx` — tarjetas `Doble Segura`, `Combinada 1`, `Combinada 2` y `No Tocar · Trampa` (cabeceras `flex-nowrap` para que las píldoras no bajen de línea).
- `src/components/TeamBadge.jsx` — logos ESPN limpios sin círculo, `loading="eager"`.
- `src/components/MatchDetailModal.jsx` — desglose en vivo del partido, esqueleto animado, `Tesis / Riesgo Crítico / Lectura vs Línea`, bajas, líderes y últimos 5.
- `src/components/tabs/CarteleraTab.jsx` — cartelera con sync en vivo cada 60 s y barra de filtros centrada.
- `src/components/tabs/ParleySonadorTab.jsx` — `Parley Soñador` + `Parley Combinado (Alto Riesgo / SGP)`.
- `src/components/tabs/ResultadosTab.jsx` — verificación en vivo por fecha contra `historial_boletos.json`.
- `src/components/tabs/BancaTab.jsx` — asignación de bankroll y calculadora Vig / `+EV`.
- `src/components/tabs/CalibracionTab.jsx` — KPIs, donut, barras, radar, área de bankroll e historial de auditorías en tarjetas legibles.
- `src/components/tabs/AgendaTab.jsx` — horarios VET reales y checklist Anti-Escudo.
- `src/utils/espnStats.js` — fetcher de `summary` en vivo con caché en memoria.

---

## 5. Estado actual (22 dic 2026)

- **PR #1 (mergeado, `6036b36`):** concurrency + rebase + `workflow_call` para deploy de GitHub Pages en verde.
- **PR #2 (mergeado, `3a7bdb4`):** copas y supercopas europeas principales añadidas.
- **PR #3 (mergeado, `c96004e`):** arregla recorte izquierdo del modal (`MatchDetailModal.jsx`).
- **PR #4 (ABIERTO, pendiente de merge):** https://github.com/Orbe7Apps/Gemini-Quant/pull/4 (`fix/modal-matchup-grid`, `mergeable_state: clean`) — cambia la tarjeta de enfrentamiento en `MatchDetailModal.jsx` a `grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]` y mueve la hora centrada arriba en móvil para eliminar el desborde derecho.

### Pendientes / próximos pasos opcionales
1. Hacer **merge del PR #4** en `main` cuando Guillermo lo apruebe y verificar el modal en iPhone real.
2. Confirmar que el `parleySonadorCombinado` ya se haya poblado en el último ciclo automático (`public/data/jornada.json`).
3. Confirmar primera auditoría real en `Resultados` y `Calibración` con los resultados del 21 dic.
4. Opcional: buscar fuente gratuita para **LVBP** si aparece una confiable.
5. Opcional: subir el `<input>` del Bankroll en `Header.jsx` a `16px` si iOS hace zoom al editarlo.
