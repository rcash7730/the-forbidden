# CyberDeck

CyberDeck is a native Android app written in Kotlin. It runs directly on Android and does not use Expo, React Native, Emergent, FastAPI, or MongoDB.

Educational articles, offline quizzes, progress, preferences, AI history, and backup/restore are stored locally. Gemini lesson and quiz generation is optional and is the only feature that needs internet access. The API key is encrypted with Android Keystore and is never included in backups.

## Build and install on a Pixel 7

Build the APK on a computer with Android Studio; Termux and Expo Go are not required.

1. Install Android Studio and its Android SDK Platform 35, Android SDK Build-Tools 35, and JDK 17.
2. Clone this repository and open its root directory in Android Studio.
3. Allow Gradle to sync, then run **Build > Build Bundle(s) / APK(s) > Build APK(s)**, or use a terminal from the repository root:

   ```sh
   ./gradlew assembleDebug
   ```

4. The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk`.
5. Enable Developer options and USB debugging on the Pixel 7, connect it to the computer, then install:

   ```sh
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   ```

   Alternatively, transfer the APK to the phone and open it to install. Android may ask you to allow installs from that file manager.

Run native unit tests with:

```sh
./gradlew testDebugUnitTest
```

The app has no hosted runtime or JavaScript development server. Gradle and the Android SDK are needed only to build the APK.

## Offline use and Gemini

- The bundled article library and offline quiz work without a network connection.
- XP, achievements, settings, and generated lesson/quiz history are stored on-device.
- To enable Gemini, open **Settings**, enter a Gemini API key, and save it. Requests go directly from the app to Google's Gemini API using fixed general-study topics. The app does not send requests to another AI provider or backend.
- Clear the key from Settings when it is no longer needed. Reinstalling the app or clearing its data removes local app data and the encrypted key.

## Backup and restore

Settings uses Android's system file picker to export or restore a JSON backup. A backup includes progress, settings, and AI history; it excludes the API key and bundled read-only articles.

To move data from the earlier app edition, export its JSON backup before removing that installation, then restore the file from the native app's Settings. App-private data cannot be transferred automatically between Expo Go and the native Android package.

## Included content

This safe local edition keeps three non-operational educational articles, the offline quiz, local XP/progress, Settings, backup/restore, and constrained Gemini lessons/quizzes. Operational tool references, command recipes, attack labs, and unrestricted prompts are intentionally excluded.
