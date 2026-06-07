# LifeGraph — Mobile App (Expo)

Native iOS + Android app for **LifeGraph**, the proof-backed personal growth timeline.
Built with **Expo (SDK 56) · Expo Router · NativeWind · TypeScript** and reuses the
existing LifeGraph **Supabase** backend and deployed **Next.js `/api`** routes.

> Web app lives in the sibling [`../lifegraph`](../lifegraph) folder. This app shares
> the same Supabase project, auth, and data model — only the UI is native.

## Architecture

```
Expo app ──┬─ supabase-js (AsyncStorage session) ──► Supabase (Auth + Postgres + RLS)
           └─ API client (Bearer token) ───────────► Deployed Next.js /api
                                                       ├─ /api/ai/*      (Groq)
                                                       ├─ /api/media/*   (R2 / Supabase)
                                                       └─ /api/user/status
```

- **Most reads/writes** go directly to Supabase under RLS (achievements, profiles, follows).
- **AI + R2 media + suspension checks** call the deployed web backend with `Authorization: Bearer <access_token>`.
- Server secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, R2 keys) stay on the web backend and are **never** bundled into the app.

## Quick start

```bash
cd LifeGraph_app
npm install
cp .env.example .env   # fill in values (see below)
npx expo start         # press i (iOS), a (Android), or scan with Expo Go
```

### Environment variables (`.env`)

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL (same as web) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon / publishable key (public-safe) |
| `EXPO_PUBLIC_STORAGE_PROVIDER` | `r2` to route proof media through the web API |
| `EXPO_PUBLIC_API_BASE_URL` | Deployed web app URL for AI + media (e.g. `https://lifegraph.example.com`). Leave blank to disable those features. |

For a locally running web backend, set `EXPO_PUBLIC_API_BASE_URL` to your machine's
LAN IP (e.g. `http://192.168.1.5:3000`) so the device can reach it.

## Project structure

```
src/
  app/                       # Expo Router routes (file-based)
    (auth)/ login, signup
    (app)/  dashboard, timeline, feed, explore, settings,
            achievements/{index,new,[id]}, story, memories,
            analyzer, circle, following, notifications
    u/[username]             # public profile (no auth)
  components/                # UI kit + shared components
  context/auth.tsx           # AuthProvider + suspension check
  lib/                       # supabase, api, storage, taxonomies (ported from web)
  types/                     # shared data shapes
```

## Scripts

| Command | Purpose |
|---------|---------|
| `npm start` | Dev server |
| `npm run ios` / `npm run android` | Open on a simulator/emulator |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build:dev` | EAS development build |
| `npm run build:preview` | EAS internal/preview build |
| `npm run build:prod` | EAS production build (iOS + Android) |
| `npm run submit:prod` | Submit to App Store + Play Store |

## Store submission (EAS)

Prerequisites: an [Expo](https://expo.dev) account, an **Apple Developer** account
($99/yr), and a **Google Play Developer** account ($25 one-time).

```bash
npm i -g eas-cli
eas login
eas init                       # links project, writes extra.eas.projectId
eas build --profile production --platform all
eas submit --profile production --platform all
```

Fill in the placeholders in [`eas.json`](./eas.json) (`appleId`, `ascAppId`,
`appleTeamId`, and the Play service-account key path) before submitting.

### Store listing metadata

- **Name:** LifeGraph
- **Subtitle:** Your proof-backed growth timeline
- **Bundle ID / package:** `com.lifegraph.app`
- **Category:** Lifestyle / Productivity
- **Description:** Capture achievements, memories, and milestones with proof, build a
  public growth portfolio, follow other creators, and let AI weave your moments into a
  life story.
- **Privacy:** collects account email and user-generated content (achievements, photos)
  stored in Supabase; photo-library and camera access used only for attaching proof and
  profile photos. Provide your hosted privacy policy + terms URLs (the web app already
  serves `/privacy` and `/terms`).
- **Screenshots:** capture Dashboard, Timeline, Feed, a public profile, and the AI
  Story screen on a 6.7" device for the required store sizes.

## Notes

- Session persistence uses **AsyncStorage** (Supabase-recommended for Expo) rather than
  SecureStore, because JWT sessions can exceed SecureStore's ~2KB per-item limit.
- AI is **Groq-only** via the web backend; no AI keys live in the app.
- Deep links use the `lifegraph://` scheme (e.g. `lifegraph://u/<username>`).
