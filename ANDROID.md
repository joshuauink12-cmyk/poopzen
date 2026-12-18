# PoopZen for Android

The Android project is on the `android-development` branch. It uses Capacitor 8, version name `1.4.0`, version code `3`, and the proposed application ID `com.poopzen.app`. Confirm that ID in Google Play Console before preparing a store release. The project's current minimum is Android 7.0 (API 24), with Android SDK 36 used to compile and target the app. Older phones still need an up-to-date Android System WebView.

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

## Local inactivity reminder

Enable the 24-hour inactivity reminder in PoopZen Settings. On Android 13 and later, Android asks for permission. If the prompt is denied or notifications are blocked, the reminder setting stays off. Use Android’s app notification settings to grant access, then enable the reminder in PoopZen.

When PoopZen leaves the screen, Android schedules a single local job with a 24-hour minimum delay. Opening PoopZen cancels the job and clears its notification. The reminder needs no network. Android may deliver it later during battery saving or Doze. Rebooting or force-stopping the app can cancel the job. Opening and leaving PoopZen again starts a fresh inactivity period.

Run the connected tests on a clean emulator or test phone. The reminder test checks the opt-in, permission handling, 24-hour scheduling, Spanish notification text, and cancellation. For a real-device check, deny the permission and confirm the setting remains off. Allow it, leave the app, and verify that one notification arrives after at least 24 hours and opens PoopZen when tapped. Return before the delay on a second run to confirm that the old reminder is canceled. Confirm version code 3 is higher than any code already uploaded to Play Console before publishing.

### Developer-only 30-second test

From `android/`, run `./gradlew -PpoopzenQuickReminder=true :app:installDebug` (on Windows, use `gradlew.bat`). This installs a separate debug app with the ID `com.poopzen.app.remindertest` and its own journal and settings. The property is off by default and affects only the debug build. Release builds always use the 24-hour minimum delay, including when the property is passed.

On an unlocked test device, open the test app, enable its inactivity reminder, allow notifications, then press Home. Keep the device awake. The OS can post the reminder after 30 seconds or later. Tap it to reopen PoopZen. Repeat and return before 30 seconds to verify cancellation. On a fresh test installation on Android 13 or later, deny the permission first and verify the setting stays off. Then allow it in Android Settings and try again. Uninstall the separate test app when finished.

To automate the scheduler, cancellation, and notification tap on an unlocked emulator or phone, run `./gradlew -PpoopzenQuickReminder=true :app:connectedDebugAndroidTest`. The real-delivery test waits for Android to run the job and taps its notification in the system shade. It allows up to two minutes for delivery to account for OS scheduling. For device runs, use the separate test installation or a clean test device.

## Words of Shitdom

Every newly saved manual or timed bowel movement opens the reward dialog. Check both save paths in airplane mode, then use Continue to dismiss it. The Android share button opens the system share sheet with a PNG from the app's cache. Cancel the chooser and share again to a trusted local app. Verify that the recipient receives only the picture, quote, credits, and PoopZen watermark. On the next share, PoopZen removes its cached share cards that are older than one day.

### Hall and foreground practice checks
The PracticeScreen bridge sets FLAG_KEEP_SCREEN_ON only while an explicitly started practice is active in the resumed activity. Pausing, completion, leaving the player and native onPause clear it. This window flag requires no permission, does not unlock a phone and does not provide background playback.

Use a short screen timeout on a physical test phone. Confirm normal timeout on the dashboard and in setup. Start a guided practice with narration, then a quick exercise, and wait past the timeout. Check that the display stays lit during each practice and sleeps normally after pause, stop or completion. Check Home, Back, a call or audio interruption, manual lock and return. Confirm that returning requires explicit resume. Check notice deferral during speech and the wisdom card. Repeat offline in both languages and test a JSON round trip in the native file picker.

### The Divine Revelation · device acceptance
RewardTouch issues one platform CLOCK_TICK from a visible, focused, resumed WebView. It does not force the device to vibrate. No vibration permission is requested. Under Settings → Reward experience, confirm that a fresh install and an upgrade both default to no ceremonial sound or touch. Enable touch only and save an ordinary manual entry. Check a single light tick with system touch feedback on and silence with system feedback off. Check again on a device with no haptic motor. Verify that edits and mood-only check-ins do not trigger it.

Run connectedDebugAndroidTest on a clean test device. With airplane mode on, check the six local cue decodes, the artwork, an immediate Continue, Android Back, screen lock and the optional PNG handoff to a receiving application. Confirm that the card has no private record details. Check delayed Hall alerts, Gut Health Check, TalkBack and large fonts. Repeat with the audio effects switch, ceremonial sound and mute toggled separately. While Zen is active, verify that a journal save never interrupts the voice, the current breathing phase or the session timer.
