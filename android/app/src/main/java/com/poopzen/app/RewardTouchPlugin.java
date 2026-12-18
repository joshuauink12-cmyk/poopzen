package com.poopzen.app;

import android.view.HapticFeedbackConstants;
import androidx.lifecycle.Lifecycle;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "RewardTouch")
public class RewardTouchPlugin extends Plugin {
    @PluginMethod
    public void tick(PluginCall call) {
        var activity = getActivity();
        activity.runOnUiThread(() -> {
            var view = getBridge().getWebView();
            if (activity.getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED)
                    && view.isShown() && view.hasWindowFocus() && view.isHapticFeedbackEnabled()) {
                // Use the system tick without overriding user or view preferences.
                view.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
            }
            call.resolve();
        });
    }
}
