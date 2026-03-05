![React](https://img.shields.io/badge/React-18-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-6-purple?logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss)
![Netlify](https://img.shields.io/badge/Deploy-Netlify-00AD99?logo=netlify)

# Che Tempo Era? ☁️

Sito meteo storico che mostra il meteo reale passato per qualsiasi comune italiano, confrontando le previsioni originali con i dati reali.

**Live:** [chetempoera.it](https://chetempoera.it)

## Funzionalità

- **Ricerca in linguaggio naturale** — scrivi "Roma Ferragosto 2023" o "Milano agosto 2019" e il sito capisce cosa cerchi
- Autocomplete di tutti i comuni italiani con debounce
- Selezione periodo: 1, 7, 14 o 30 giorni
- **WeatherCard con carosello a 4 slide:**
  - Riepilogo giornaliero con badge accuratezza (✓ Azzeccata / ~ Vicina / ✗ Sbagliata)
  - Precipitazioni: grafico orizzontale actual vs previsione
  - Temperatura: grafico orario actual vs previsione
  - Vento: grafico orario con direzione actual vs previsione
- Dati orari caricati in lazy (solo al primo swipe) con cache in memoria
- Dark mode automatica (da sistema) con toggle manuale auto/light/dark
- Sidebar con preferiti e posizione predefinita — persistente su desktop, overlay su mobile
- Preferiti, posizione default e tema salvati in cookie
- Completamente mobile-friendly con swipe nativo

## Stack

- **Frontend:** React 18 + TypeScript + Vite
- **Stile:** Tailwind CSS v4 + CSS custom properties
- **Grafici:** Recharts
- **Carosello:** Swiper.js
- **Deploy:** Netlify (statico, no server)

## API

Tutte gratuite, senza API key, CORS-friendly:

| Servizio | URL |
|---|---|
| Geocoding comuni IT | `geocoding-api.open-meteo.com` |
| Dati meteo reali (ERA5, dal 1940) | `archive-api.open-meteo.com` |
| Previsioni storiche (dal 2021) | `historical-forecast-api.open-meteo.com` |

## Sviluppo locale

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Output in `dist/`, pronto per il deploy su Netlify.
