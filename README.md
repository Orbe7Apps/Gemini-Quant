# Gemini Quant

Panel web en **React (Vite + Tailwind CSS)** para análisis cuantitativo deportivo 100% gratuito: obtiene la cartelera real diaria desde endpoints públicos de ESPN (Fútbol Europeo y NBA) y la analiza con **Gemini (`gemini-3.5-flash-lite`)** siguiendo el Manual Maestro de Gemini Quant.

## Inicio rápido

```bash
npm install
npm run dev
```

Compilar para producción:

```bash
npm run build
```

## Dónde pegar tu `GEMINI_API_KEY` (100% seguro)

Nunca pongas tu clave dentro de `src/` ni en el frontend.

### 1. En local (para probar el script en tu PC)
1. Copia `.env.example` como `.env` en la raíz del proyecto.
2. Pega tu clave de Google AI Studio:
   ```env
   GEMINI_API_KEY=tu_clave_real
   ```
3. Ejecuta el script cargando el `.env` (Node 20+/22+):
   ```bash
   node --env-file=.env scripts/actualizar_jornada.mjs
   ```
   Esto sobrescribe `public/data/jornada.json` con la cartelera real del día.

### 2. En GitHub Actions (automatización diaria sin tocar nada)
1. Sube este proyecto a tu repositorio de GitHub.
2. Ve a **Settings → Secrets and variables → Actions → New repository secret**.
3. Crea un secreto llamado exactamente:
   - Name: `GEMINI_API_KEY`
   - Value: tu clave de Gemini.
4. Opcional: en la pestaña **Variables**, puedes crear `GEMINI_MODEL` (por defecto usa `gemini-3.5-flash-lite`).

El workflow `.github/workflows/actualizar-quant.yml` correrá automáticamente en hora Venezuela (**VET / UTC-4**):
- **7:00 AM VET** (`0 11 * * *`): Estudio inicial, auditoría y cartelera oficial.
- **12:00 PM VET** (`0 16 * * *`): Revisión previa Fútbol Europeo (rotación, bajas y líneas).
- **4:30 PM VET** (`30 20 * * *`): Parte médico vespertino de la NBA.
- **9:00 PM VET** (`0 1 * * *`): Auditoría post-jornada, calibración y evolución del bankroll.
