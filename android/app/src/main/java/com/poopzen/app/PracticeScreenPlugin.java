package com.poopzen.app;

import android.view.WindowManager;
import androidx.lifecycle.Lifecycle;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "PracticeScreen")
public class PracticeScreenPlugin extends Plugin {
    @PluginMethod
    public void setActive(PluginCall call) {
        boolean active = Boolean.TRUE.equals(call.getBoolean("active"));
        var activity = getActivity();
        activity.runOnUiThread(() -> {
            int flag = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON;
            // Do not reapply a pending grant after onPause.
            if (active && activity.getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED)) {
                activity.getWindow().addFlags(flag);
            } else {
                activity.getWindow().clearFlags(flag);
            }
            call.resolve();
        });
    }
}
