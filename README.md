# RailCut Studio

Interactive **2D-on-3D Video-as-Code** vertical animation engine (`9:16` · `1080×1920` · `30 fps`) built with React, Three.js, Express, neural voiceovers, one-click YouTube Shorts publishing, and Remotion + GitHub Actions repository export.

## Features

- **51 Contrarian Engineering & Physics Parables**: Browse and play 51 complete multi-shot vertical shorts (including *Why Perfect Railroads Don't Work*, arches, skyscrapers, aerodynamics, optics, and mechanics) in **Movies (51)**.
- **Live 9:16 Three.js Stage + Kinetic Captions**: Real-time camera choreography (`cut`, `swoop`, `whip_pan`), 2D billboard characters, physics stress HUD, procedural Web Audio SFX, and word-highlighted captions.
- **Interactive Storyboard & Physics Lab**: Edit shot duration, captions, narration scripts, camera positions, temperatures/loads, and simulate thermal expansion (`ΔL = α · L · ΔT`) and stress thresholds live.
- **Direct Human Neural Voiceover (No API Key Required)**: Synthesizes shot-by-shot or full-movie MP3 voiceovers via the built-in `/api/tts` endpoint powered by `msedge-tts` (`Andrew`, `Aria`, `Brian`, `Ava`, `Ryan`).
- **One-Click YouTube Shorts Publishing**: Connect your Google/YouTube account via **Connect YouTube**, render `9:16` video + mixed voiceover directly in the browser, and upload via **Publish Short**.
- **Export Remotion + GitHub Actions Repo**: Download a standalone Remotion ZIP (`Export Remotion Repo`) pre-configured with `src/MainComposition.tsx`, `scripts/generate-tts.mjs`, `scripts/upload-youtube.mjs`, bundled `public/audio/*.mp3` clips, and `.github/workflows/render-and-upload-youtube.yml`.
- **AI Director (Optional)**: Generate brand-new 2D-on-3D storyboards from a prompt using Gemini when `GEMINI_API_KEY` is configured.

---

## Quickstart (Local Development)

### Prerequisites

- **Node.js** `20+` (Node `22` recommended) and `npm`

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables (optional)

Copy `.env.example` to `.env` if you want to enable the **AI Director** tab (`GEMINI_API_KEY`):

```bash
cp .env.example .env
```

> **Note:** Playing all 51 3D movies, generating human voiceovers (`/api/tts`), editing storyboards, and exporting Remotion ZIPs all work **without** a Gemini API key.

### 3. Run the studio

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Express + Vite development server on port `3000` |
| `npm run build` | Builds the production frontend bundle into `dist/` |
| `npm start` | Runs the production server (`server.ts`) |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Runs unit tests for physics simulations and Remotion export |

---

## Deploying to GitHub Pages

This repository includes `.github/workflows/deploy-pages.yml` to automatically lint, test, build, and publish the frontend to **GitHub Pages** whenever you push to `main` (or `master`).

### One-Time GitHub Setup

1. Push this repository (including `.github/workflows/deploy-pages.yml`) to GitHub.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push a commit to `main` (or run **Actions → Deploy RailCut Studio to GitHub Pages → Run workflow**).
5. Once the workflow finishes, your live site URL appears under **Settings → Pages** and in the workflow's **deploy** step (`https://<username>.github.io/<repo-name>/`).

### Static GitHub Pages vs. Full-Stack Mode

- **Works on static GitHub Pages**: All 51 3D movies, Storyboard editor, Physics Lab, browser SFX, Repo & Code viewer, Remotion ZIP export, and in-browser WebM rendering.
- **Requires running the Node server (`npm run dev` or `npm start`)**: Server routes `/api/tts` (neural MP3 voiceover generation) and `/api/generate-storyboard` (Gemini AI Director).
- **YouTube OAuth on custom domains**: If you use **Connect YouTube** from your own `*.github.io` domain, add `<username>.github.io` under **Authentication → Settings → Authorized domains** in your Firebase project.

---

## Automated Remotion Rendering & YouTube Upload (Exported Repo)

To render `1080×1920` MP4s headlessly in GitHub Actions and publish them automatically to YouTube:

1. Open RailCut Studio and click **Export Remotion Repo** (or open the **Repo & Code** tab).
2. Unzip and push the exported project to a GitHub repository.
3. Add the following **Repository Secrets** under **Settings → Secrets and variables → Actions** in that exported repo:
   - `YOUTUBE_CLIENT_ID`
   - `YOUTUBE_CLIENT_SECRET`
   - `YOUTUBE_REFRESH_TOKEN`
4. Run **Actions → Render & Upload YouTube Short** (`.github/workflows/render-and-upload-youtube.yml`).

---

## Project Structure

```text
.
├── .github/workflows/
│   ├── deploy-pages.yml        # Builds & deploys static studio to GitHub Pages
│   └── ci.yml                  # Typecheck, unit tests, and build check on PRs
├── server.ts                   # Express server (/api/tts, /api/generate-storyboard, Vite middleware)
├── src/
│   ├── App.tsx                 # Main studio workspace, transport, YouTube publish orchestration
│   ├── components/             # StageViewport, MovieLibraryPanel, StoryboardPanel, ThermalLabPanel, etc.
│   ├── data/                   # 51 parabolic engineering storyboards (movieCatalog.ts)
│   ├── three/                  # Three.js procedural 3D scenes & 2D character sprites
│   └── utils/                  # Physics math, Remotion generator, Web Audio SFX, YouTube OAuth/recorder
├── vite.config.ts              # Vite configuration (supports VITE_BASE_PATH for GitHub Pages)
└── package.json
```
