# CyberDeck — Cybersecurity Learning App

A comprehensive ethical hacking / cybersecurity learning platform for mobile (Expo React Native).

## Core Features
- **Home Dashboard** — Animated cyber dashboard with live stats (tools, articles, commands, labs), operator level, XP progress bar, achievements, quick actions.
- **Knowledge Library** — 7 pre-seeded articles across Methodology, Linux, Networking, Python, Android, GitHub. Filter chip row (single-line horizontal), tap for full article view with markdown-rendered body and copyable code blocks.
- **Tool Encyclopedia** — 12 pre-seeded pentest tools (Nmap, Wireshark, Metasploit, Burp Suite, Gobuster, FFUF, Hydra, SQLMap, John, Hashcat, Aircrack-ng, Bettercap). Search + category chips. 2-column grid. Detail page with install, key commands, pro tips.
- **Command Reference** — 20 pre-seeded commands across Recon/Linux/Networking/Password/Web/Android/GitHub. Search + category chips. Each command has code block with copy button + example.
- **Scenario Academy** — 6 pre-seeded pentesting labs (Easy → Hard). XP rewards, difficulty chips, mark-complete flow that updates XP and unlocks achievements (First Blood, Script Kiddie, l33t hax0r).
- **AI Expansion Engine** — BYOK Gemini integration (user provides their own key). Generates lessons, quizzes, scenarios, tool docs. History persisted. Uses `gemini-2.5-pro` for lessons/scenarios and `gemini-2.5-flash` for quizzes/short docs.
- **Settings** — Gemini API key (masked input, save/clear), landscape toggle, backup (JSON to clipboard), restore (from clipboard), reseed base content, reset progress.

## Tech
- Backend: FastAPI + MongoDB (Motor), google-genai SDK for BYOK Gemini
- Frontend: Expo Router (file-based), React Native, react-native-reanimated for pulse animation, expo-secure-store for key storage
- Design: Personality 7 Dark-First Utility — cyberpunk terminal aesthetic (Electric Cyan #00FF9D on obsidian bg)

## Backend Endpoints (all /api prefixed)
GET /, POST /seed, GET /stats, GET /tools, GET /tools/{slug}, GET /library, GET /library/{slug}, GET /commands, GET /scenarios, GET /scenarios/{slug}, GET /progress, POST /progress, POST /progress/reset, POST /generate, GET /ai/history, DELETE /ai/history/{id}, GET /backup, POST /restore
