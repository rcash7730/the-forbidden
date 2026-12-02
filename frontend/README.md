# CyberDeck frontend

The app is fully local-first; only optional Gemini lesson/quiz generation needs internet. See the [repository README](../README.md) for the exact Pixel 7 Termux + Expo Go setup, local data behavior, key storage, and backup instructions.

From this directory:

```sh
yarn install --frozen-lockfile
npx expo start --lan
```

Quality checks:

```sh
npx tsc --noEmit
npx expo lint
```
