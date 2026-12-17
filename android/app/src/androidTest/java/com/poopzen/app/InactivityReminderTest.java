package com.poopzen.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.job.JobScheduler;
import android.content.Context;
import android.os.SystemClock;
import android.service.notification.StatusBarNotification;
import android.os.Build;
import androidx.lifecycle.Lifecycle;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class InactivityReminderTest {
    private StatusBarNotification[] awaitNotifications(NotificationManager manager, int count) {
        long deadline = SystemClock.elapsedRealtime() + 5000;
        StatusBarNotification[] active;
        do {
            active = manager.getActiveNotifications();
            if (active.length == count) return active;
            SystemClock.sleep(50);
        } while (SystemClock.elapsedRealtime() < deadline);
        assertEquals(count, active.length);
        return active;
    }

    @Test
    public void schedulesOneLocalJobOnExitAndCancelsJobAndNotificationOnReturn() {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        Context context = instrumentation.getTargetContext();
        JobScheduler scheduler = context.getSystemService(JobScheduler.class);
        NotificationManager notifications = context.getSystemService(NotificationManager.class);
        InactivityReminder.setEnabled(context, false);

        try (var scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.moveToState(Lifecycle.State.CREATED);
            assertNull(scheduler.getPendingJob(InactivityReminder.ID));
            scenario.moveToState(Lifecycle.State.RESUMED);

            if (Build.VERSION.SDK_INT >= 33 && !InactivityReminder.permitted(context)) {
                InactivityReminder.setEnabled(context, true);
                scenario.moveToState(Lifecycle.State.CREATED);
                assertNull(scheduler.getPendingJob(InactivityReminder.ID));
                scenario.moveToState(Lifecycle.State.RESUMED);
                instrumentation.getUiAutomation().grantRuntimePermission(context.getPackageName(),
                    Manifest.permission.POST_NOTIFICATIONS);
            }

            InactivityReminder.setEnabled(context, true);
            scenario.moveToState(Lifecycle.State.CREATED);
            var job = scheduler.getPendingJob(InactivityReminder.ID);
            assertNotNull(job);
            assertEquals(24 * 60 * 60 * 1000L, job.getMinLatencyMillis());
            assertFalse(job.isPeriodic());
            assertFalse(job.isPersisted());

            instrumentation.runOnMainSync(() -> {
                InactivityReminder.setLanguage(context, "es");
                InactivityReminder.deliver(context);
            });
            var active = awaitNotifications(notifications, 1);
            assertEquals(InactivityReminder.ID, active[0].getId());
            var notification = active[0].getNotification();
            assertEquals("PoopZen", notification.extras.getCharSequence(Notification.EXTRA_TITLE).toString());
            assertEquals("¿Ya cagaste hoy?", notification.extras.getCharSequence(Notification.EXTRA_TEXT).toString());
            assertNotNull(notification.contentIntent);

            scenario.moveToState(Lifecycle.State.RESUMED);
            assertNull(scheduler.getPendingJob(InactivityReminder.ID));
            instrumentation.runOnMainSync(() -> InactivityReminder.deliver(context));
            awaitNotifications(notifications, 0);

            scenario.moveToState(Lifecycle.State.CREATED);
            assertNotNull(scheduler.getPendingJob(InactivityReminder.ID));
            InactivityReminder.setEnabled(context, false);
            assertNull(scheduler.getPendingJob(InactivityReminder.ID));
        } finally {
            InactivityReminder.setEnabled(context, false);
            InactivityReminder.setLanguage(context, "en");
        }
    }
}
