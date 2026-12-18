package com.poopzen.app;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(PracticeScreenPlugin.class);
        registerPlugin(RewardTouchPlugin.class);
        registerPlugin(BackupFilesPlugin.class);
        registerPlugin(ReminderPlugin.class);
        registerPlugin(WisdomSharePlugin.class);
        super.onCreate(savedInstanceState);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null) {
                    moveTaskToBack(true);
                    return;
                }
                var webView = getBridge().getWebView();
                webView.evaluateJavascript(
                    "window.dispatchEvent(new Event('poopzen-native-back',{cancelable:true}))",
                    result -> {
                        if ("false".equals(result)) return;
                        if (webView.canGoBack()) webView.goBack();
                        else moveTaskToBack(true);
                    }
                );
            }
        });
    }

    @Override
    public void onStart() {
        super.onStart();
        InactivityReminder.entered(this);
    }

    @Override
    public void onStop() {
        super.onStop();
        if (!isChangingConfigurations()) InactivityReminder.left(this);
    }

    @Override
    public void onResume() {
        super.onResume();
        if (getBridge() != null) {
            getBridge().getWebView().evaluateJavascript(
                "window.dispatchEvent(new Event('poopzen-native-resume'))", null
            );
        }
    }

    @Override
    public void onPause() {
        getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (getBridge() != null) {
            getBridge().getWebView().evaluateJavascript(
                "window.dispatchEvent(new Event('poopzen-native-pause'))", null
            );
        }
        super.onPause();
    }
}
