package com.poopzen.app;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class ReminderDelayTest {
    @Test
    public void reminderDelayMatchesBuildVariant() {
        long expected = Boolean.getBoolean("poopzen.quickReminder") ? 30_000L : 86_400_000L;
        assertEquals(expected, ReminderDelay.MINIMUM_LATENCY_MS);
    }
}
