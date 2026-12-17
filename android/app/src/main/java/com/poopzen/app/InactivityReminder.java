package com.poopzen.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import java.util.concurrent.TimeUnit;

final class InactivityReminder {
    static final int ID = 2480;
    static final long DELAY = TimeUnit.HOURS.toMillis(24);
    static final String CHANNEL = "inactivity";
    private static boolean foreground;

    private InactivityReminder() {}

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences("poopzen.reminder", Context.MODE_PRIVATE);
    }

    static boolean enabled(Context context) {
        return preferences(context).getBoolean("enabled", false);
    }

    static void setEnabled(Context context, boolean enabled) {
        preferences(context).edit().putBoolean("enabled", enabled).apply();
        if (!enabled) cancel(context);
    }

    static void setLanguage(Context context, String language) {
        preferences(context).edit().putBoolean("spanish", "es".equals(language)).apply();
    }

    static boolean permitted(Context context) {
        if (Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            return false;
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (!manager.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
            return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
        }
        return true;
    }

    static void entered(Context context) {
        foreground = true;
        cancel(context);
    }

    static void left(Context context) {
        foreground = false;
        if (!enabled(context) || !permitted(context)) return;

        JobInfo job = new JobInfo.Builder(ID, new ComponentName(context, InactivityReminderJob.class))
            .setMinimumLatency(DELAY)
            .build();
        context.getSystemService(JobScheduler.class).schedule(job);
    }

    private static void cancel(Context context) {
        context.getSystemService(JobScheduler.class).cancel(ID);
        context.getSystemService(NotificationManager.class).cancel(ID);
    }

    static void deliver(Context context) {
        if (foreground || !enabled(context) || !permitted(context)) return;

        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26) {
            boolean spanish = preferences(context).getBoolean("spanish", false);
            manager.createNotificationChannel(new NotificationChannel(CHANNEL,
                spanish ? "Recordatorio de inactividad" : "Inactivity reminder", NotificationManager.IMPORTANCE_DEFAULT));
        }
        Intent open = Intent.makeMainActivity(new ComponentName(context, MainActivity.class));
        PendingIntent tap = PendingIntent.getActivity(context, ID, open, PendingIntent.FLAG_IMMUTABLE);
        String copy = preferences(context).getBoolean("spanish", false) ? "¿Ya cagaste hoy?" : "Did you poop today?";
        try {
            manager.notify(ID, new NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_reminder)
                .setContentTitle(context.getString(R.string.app_name))
                .setContentText(copy)
                .setContentIntent(tap)
                .setAutoCancel(true)
                .setOnlyAlertOnce(true)
                .build());
        } catch (SecurityException ignored) {
            // Permission may be revoked between checking and posting.
        }
    }
}
