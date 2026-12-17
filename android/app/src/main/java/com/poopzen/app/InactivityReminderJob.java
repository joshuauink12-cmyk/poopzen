package com.poopzen.app;

import android.app.job.JobParameters;
import android.app.job.JobService;

public class InactivityReminderJob extends JobService {
    @Override
    public boolean onStartJob(JobParameters parameters) {
        InactivityReminder.deliver(this);
        return false;
    }

    @Override
    public boolean onStopJob(JobParameters parameters) {
        return false;
    }
}
