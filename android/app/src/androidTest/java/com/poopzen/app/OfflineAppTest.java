package com.poopzen.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertFalse;

import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class OfflineAppTest {
    private String evaluate(ActivityScenario<MainActivity> scenario, String script) throws Exception {
        var value = new AtomicReference<String>();
        var ready = new CountDownLatch(1);
        scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(script, result -> {
            value.set(result);
            ready.countDown();
        }));
        assertTrue("WebView did not respond", ready.await(10, TimeUnit.SECONDS));
        return value.get();
    }

    private void waitFor(ActivityScenario<MainActivity> scenario, String expression) throws Exception {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(45);
        do {
            if ("true".equals(evaluate(scenario,expression))) return;
            Thread.sleep(250);
        } while (System.nanoTime() < deadline);
        assertEquals("true",evaluate(scenario,expression));
    }

    @Test
    public void onlyDedicatedWisdomProviderIsAvailableForFileSharing() {
        var context = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().getTargetContext();
        var manager = context.getPackageManager();
        String id = context.getPackageName();
        assertNull(manager.resolveContentProvider(id + ".fileprovider", 0));
        var provider = manager.resolveContentProvider(id + ".wisdomshare", 0);
        assertNotNull(provider);
        assertFalse(provider.exported);
        assertTrue(provider.grantUriPermissions);
    }

    @Test
    public void loadsBundledAppAndAudioWithoutInternetPermissionAndKeepsLocalStorage() throws Exception {
        try (var scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(activity -> assertEquals(
                android.content.pm.PackageManager.PERMISSION_DENIED,
                activity.checkSelfPermission(android.Manifest.permission.INTERNET)
            ));
            waitFor(scenario,"location.origin === 'https://localhost' && !!document.querySelector('#page h1')");
            evaluate(scenario,"fetch('./audio/inner-peace.mp3').then(r => r.arrayBuffer()).then(b => window.audioReady=b.byteLength>1000); true");
            waitFor(scenario,"window.audioReady === true && typeof Capacitor.nativePromise === 'function'");
            evaluate(scenario, """
                (async () => {
                    const decoder = new OfflineAudioContext(1, 24000, 24000);
                    for (const id of ['af_heart','am_michael','ef_dora','em_alex']) {
                        const response = await fetch('./narration/' + id + '/in.mp3');
                        const clip = await decoder.decodeAudioData(await response.arrayBuffer());
                        if (!response.ok || clip.duration < 0.3 || clip.numberOfChannels !== 1) return;
                    }
                    window.voicesReady = true;
                })(); true
                """);
            waitFor(scenario,"window.voicesReady === true");
            evaluate(scenario, """
                (async () => {
                    const decoder = new OfflineAudioContext(2, 44100, 44100);
                    const {sounds} = await import('./ceremony.js');
                    if (sounds.length !== 6) return;
                    for (const id of sounds) {
                        const file = await fetch('./revelation/' + id + '.mp3');
                        const cue = await decoder.decodeAudioData(await file.arrayBuffer());
                        if (!file.ok || cue.duration < 1 || cue.duration > 2.1) return;
                    }
                    window.ceremonyReady = true;
                })(); true
                """);
            waitFor(scenario,"window.ceremonyReady === true");
            evaluate(scenario, """
                import('./wisdom-data.js').then(async ({images,quotes}) => {
                    const response = await fetch('./wisdom/images/' + images[0].id + '.webp');
                    const bytes = new Uint8Array(await response.arrayBuffer());
                    window.wisdomReady = response.ok && images.length === 200 && quotes.length === 500
                        && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP';
                }); true
                """);
            waitFor(scenario,"window.wisdomReady === true");

            String key = "poopzen.test." + java.util.UUID.randomUUID();
            try {
                evaluate(scenario,"localStorage.setItem('" + key + "','persisted'); true");
                scenario.recreate();
                waitFor(scenario,"!!document.querySelector('#page h1') && localStorage.getItem('" + key + "') === 'persisted'");
            } finally {
                evaluate(scenario,"localStorage.removeItem('" + key + "'); true");
            }
        }
    }
}
