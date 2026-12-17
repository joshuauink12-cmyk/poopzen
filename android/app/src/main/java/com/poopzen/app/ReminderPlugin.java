package com.poopzen.app;

import android.Manifest;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name = "InactivityReminder", permissions = {
    @Permission(alias = "notifications", strings = {Manifest.permission.POST_NOTIFICATIONS})
})
public class ReminderPlugin extends Plugin {
    @PluginMethod
    public void sync(PluginCall call) {
        InactivityReminder.setLanguage(getContext(), call.getString("language"));
        boolean enabled = InactivityReminder.enabled(getContext()) && InactivityReminder.permitted(getContext());
        call.resolve(new JSObject().put("enabled", enabled));
    }

    @PluginMethod
    public void setEnabled(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (!Boolean.TRUE.equals(call.getBoolean("enabled"))) {
                InactivityReminder.setEnabled(getContext(), false);
                call.resolve(new JSObject().put("enabled", false));
            } else if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
                requestPermissionForAlias("notifications", call, "notificationsResolved");
            } else {
                notificationsResolved(call);
            }
        });
    }

    @PermissionCallback
    private void notificationsResolved(PluginCall call) {
        boolean allowed = InactivityReminder.permitted(getContext());
        InactivityReminder.setEnabled(getContext(), allowed);
        call.resolve(new JSObject().put("enabled", allowed));
    }
}
