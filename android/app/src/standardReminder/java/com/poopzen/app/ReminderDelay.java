package com.poopzen.app;

import java.util.concurrent.TimeUnit;

final class ReminderDelay {
    static final long MINIMUM_LATENCY_MS = TimeUnit.HOURS.toMillis(24);

    private ReminderDelay() {}
}
