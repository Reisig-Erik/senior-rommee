# Senior Rommee

Browser-basiertes Rommee-Spiel für Senioren mit KI-Gegnern, Multiplayer und Voice Chat.

**Ziel:** Einsamkeit bekämpfen durch Beschäftigung und soziale Interaktion.

## Features

- **Deutsches Rommee** - Klassische Regeln (2x52 + Joker, 40 Punkte Erstauslage)
- **KI-Gegner** - Spiele alleine gegen die KI
- **Multiplayer** - Quick Match mit 2-4 Spielern
- **Voice Chat** - Sprich mit anderen Spielern (WebRTC P2P)
- **Seniorenfreundlich** - Große Karten, hoher Kontrast, Audio-Feedback
- **Kein Account nötig** - Gast-Modus für sofortigen Spielspaß

## Tech Stack

- **Frontend:** React 18 + Vite + Tailwind CSS
- **Backend:** Cloudflare Workers + Hono
- **Realtime:** Durable Objects (WebSocket)
- **Database:** Cloudflare D1 (SQLite)
- **Storage:** Cloudflare R2
- **Voice:** WebRTC P2P mit Cloudflare TURN/STUN

## Projekt-Struktur

```
senior-rommee/
├── apps/
│   ├── web/           # React Frontend
│   └── worker/        # Cloudflare Worker Backend
├── packages/
│   └── shared/        # Geteilte Types & Spiellogik
└── scripts/           # Build & Deploy Scripts
```

## Schnellstart

### Voraussetzungen

- Node.js >= 20
- pnpm >= 9
- Cloudflare Account

### Installation

```bash
# Repository klonen
git clone https://github.com/Reisig-Erik/senior-rommee.git
cd senior-rommee

# Dependencies installieren
pnpm install

# Shared Package bauen
pnpm --filter @senior-rommee/shared build
```

### Cloudflare Setup

```bash
# 1. Login bei Cloudflare
cd apps/worker
npx wrangler login

# 2. D1 Database erstellen
npx wrangler d1 create senior-rommee-db
# Kopiere die database_id in wrangler.toml

# 3. Schema anwenden
npx wrangler d1 execute senior-rommee-db --file=./schema.sql

# 4. R2 Bucket erstellen
npx wrangler r2 bucket create senior-rommee-assets
```

### Entwicklung

```bash
# In zwei Terminals:

# Terminal 1: Worker starten
pnpm dev:worker

# Terminal 2: Frontend starten
pnpm dev:web
```

Öffne http://localhost:3000

### Deployment

```bash
# Worker deployen
pnpm --filter @senior-rommee/worker deploy

# Frontend auf Cloudflare Pages deployen
# (Verbinde das Repo in Cloudflare Dashboard)
```

## Spielregeln (Deutsches Rommee)

1. **Karten:** 2x52 + 6 Joker = 110 Karten
2. **Handkarten:** 13 pro Spieler
3. **Erstauslage:** Mind. 40 Punkte
4. **Sätze:** 3-4 gleiche Werte (z.B. 7♠7♥7♦)
5. **Reihen:** Mind. 3 aufeinanderfolgende einer Farbe
6. **Joker:** Ersetzt jede Karte
7. **Anlegen:** Nach Erstauslage an eigene/fremde Auslagen
8. **Gewinn:** Alle Handkarten ablegen

## Lizenz

MIT

## Beitragen

Pull Requests willkommen! Bitte stelle sicher, dass:
- Tests bestehen (`pnpm test`)
- TypeScript kompiliert (`pnpm typecheck`)
- Code formatiert ist (`pnpm lint`)
