# PoopZen for Android

The Android project is on the `android-development` branch. It uses Capacitor 8, version name `1.2.0`, version code `1`, and the proposed application ID `com.poopzen.app`. Confirm that ID in Google Play Console before preparing a store release. The project's current minimum is Android 7.0 (API 24), with Android SDK 36 used to compile and target the app. Older phones still need an up-to-date Android System WebView.

## Open in Android Studio on Windows

1. Install Git, Node.js **22 or newer**, and a current Android Studio. In Android Studio's **SDK Manager**, install **Android 16 (API 36)**, **Android SDK Platform-Tools**, and **Android SDK Build-Tools 36.0.0**. Set the **Gradle JDK** to Android Studio's bundled JBR 21 or a JDK 21 installation.
2. Open PowerShell and run:

   ```powershell
   git clone --branch android-development https://github.com/joshuauink12-cmyk/poopzen.git
   Set-Location poopzen
   npm ci
   npm run android:sync
   ```

3. In Android Studio choose **Open** and select the repository's `android` folder. Wait for Gradle Sync. You can also run `npm run android:open` from the repository root.
4. Use **Device Manager** to start a recent emulator, or connect an Android phone with USB debugging enabled. Select the **app** configuration and press **Run**.

Run `npm run android:sync` again from the repository root after changing web code or audio. It rebuilds and copies the bundled pages and all audio into the Android project. The Android app runs from an internal `https://localhost` WebView origin and works without requesting network or shared-storage access. These commands do not update Vercel.

## Test and build a debug APK

From the repository root in PowerShell:

```powershell
npm test
npm run android:sync
Set-Location android
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug
```

The debug APK is at `android\app\build\outputs\apk\debug\app-debug.apk` relative to the repository root. With an emulator or phone connected, run `.\gradlew.bat :app:connectedDebugAndroidTest` from the Android folder to test offline startup, audio asset loading, and WebView storage retention. For a future signed build, use Android Studio's **Build → Generate Signed App Bundle or APK** with a private release keystore.

## Manual checks on an Android phone

- Switch the phone to airplane mode. Open PoopZen, log an entry, and play a guided meditation and an ambient track. Confirm the notes and preferences remain after restarting the app.
- In **Settings → Your data**, export JSON and CSV and save them in Downloads using Android's file picker. Open both files and check their contents. Import the JSON twice using **Merge** and verify duplicates are skipped. Try cancelling the picker, and test the copy-and-paste fallback.
- Check keyboard resizing while typing in Journal and Settings. Try Back with the keyboard visible, with a dialog open, and after navigating between screens. Check a device with a cutout and compare gesture and button navigation.
- Play audio and press Home. Audio pauses when PoopZen leaves the foreground. Return and resume from the on-screen controls. Test dark mode, Spanish, rotation, Bluetooth, and audio interruptions on a physical device.

The app stays free and contains no ads, trackers, subscriptions, or accounts. Android storage is local to this installation. To move records from the Vercel version, export JSON from the browser and import it into Android. App data clearing and uninstalling can remove local records, so keep a backup you control. No Play Store publication is part of this branch.
