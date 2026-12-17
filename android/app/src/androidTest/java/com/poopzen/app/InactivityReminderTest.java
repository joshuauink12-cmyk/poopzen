package com.poopzen.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assume.assumeTrue;

import android.Manifest;
import android.app.Notification;
import android.app.UiAutomation;
import android.app.NotificationManager;
import android.app.job.JobScheduler;
import android.content.Context;
import android.os.Build;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityNodeInfo;
import android.service.notification.StatusBarNotification;
import androidx.lifecycle.Lifecycle;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry;
import androidx.test.runner.lifecycle.Stage;
import java.io.IOException;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.BooleanSupplier;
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
            long expectedDelay = context.getPackageName().endsWith(".remindertest") ? 30_000L : 86_400_000L;
            assertEquals(expectedDelay, job.getMinLatencyMillis());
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
            assertEquals(context.getPackageName(), notification.contentIntent.getCreatorPackage());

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

    @Test
    public void quickBuildDeliversOnceThroughJobSchedulerAndTappingOpensPoopZen() throws IOException {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        var context = instrumentation.getTargetContext();
        assumeTrue(context.getPackageName().endsWith(".remindertest"));

        UiAutomation automation = instrumentation.getUiAutomation();
        var scheduler = context.getSystemService(JobScheduler.class);
        var notifications = context.getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 33) {
            automation.grantRuntimePermission(context.getPackageName(), Manifest.permission.POST_NOTIFICATIONS);
        }
        try (var scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(activity -> {
                InactivityReminder.setLanguage(activity, "en");
                InactivityReminder.setEnabled(activity, true);
            });

            // Leave once to verify returning before the delay cancels the real job.
            scenario.moveToState(Lifecycle.State.CREATED);
            assertNotNull(scheduler.getPendingJob(InactivityReminder.ID));
            scenario.moveToState(Lifecycle.State.RESUMED);
            assertNull(scheduler.getPendingJob(InactivityReminder.ID));

            // This run goes through Android's scheduler and notification shade with no forced job execution.
            shell(automation, "input keyevent KEYCODE_HOME");
            assertTrue("Backgrounding must schedule the reminder",
                await(() -> scheduler.getPendingJob(InactivityReminder.ID) != null, 5_000));
            assertEquals(30_000L, scheduler.getPendingJob(InactivityReminder.ID).getMinLatencyMillis());
            assertEquals(0, notifications.getActiveNotifications().length);
            assertTrue("Android did not deliver the reminder within the test window",
                await(() -> notifications.getActiveNotifications().length == 1, 120_000));
            assertTrue("The one-shot job should finish",
                await(() -> scheduler.getPendingJob(InactivityReminder.ID) == null, 5_000));

            shell(automation, "cmd statusbar expand-notifications");
            assertTrue("Could not tap the reminder in the notification shade",
                await(() -> tapNotification(automation, "Did you poop today?"), 10_000));
            assertTrue("Tapping did not resume PoopZen", await(() -> {
                var resumed = new AtomicBoolean();
                instrumentation.runOnMainSync(() -> resumed.set(ActivityLifecycleMonitorRegistry.getInstance()
                    .getActivitiesInStage(Stage.RESUMED).stream().anyMatch(MainActivity.class::isInstance)));
                return resumed.get();
            }, 10_000));
            awaitNotifications(notifications, 0);
        } finally {
            InactivityReminder.setEnabled(context, false);
            shell(automation, "cmd statusbar collapse");
        }
    }

    private static boolean await(BooleanSupplier condition, long timeoutMs) {
        long deadline = SystemClock.elapsedRealtime() + timeoutMs;
        do {
            if (condition.getAsBoolean()) return true;
            SystemClock.sleep(100);
        } while (SystemClock.elapsedRealtime() < deadline);
        return false;
    }

    private static boolean tapNotification(UiAutomation automation, String message) {
        AccessibilityNodeInfo root = automation.getRootInActiveWindow();
        if (root == null) return false;
        for (AccessibilityNodeInfo match : root.findAccessibilityNodeInfosByText(message)) {
            for (AccessibilityNodeInfo node = match; node != null; node = node.getParent()) {
                if (node.isClickable() && node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true;
            }
        }
        return false;
    }

    private static void shell(UiAutomation automation, String command) throws IOException {
        try (var output = new ParcelFileDescriptor.AutoCloseInputStream(automation.executeShellCommand(command))) {
            byte[] buffer = new byte[512];
            while (output.read(buffer) != -1) {
                // Drain the shell command so the input action completes before the next check.
            }
        }
    }
}
