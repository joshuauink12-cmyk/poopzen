package com.poopzen.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;

@CapacitorPlugin(name = "BackupFiles")
public class BackupFilesPlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        String filename = call.getString("filename");
        if (call.getString("content") == null) {
            call.reject("Missing backup content");
            return;
        }
        final String mime;
        try {
            mime = BackupDocument.mimeType(filename);
        } catch (IllegalArgumentException ex) {
            call.reject("Invalid backup filename");
            return;
        }

        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(mime)
            .putExtra(Intent.EXTRA_TITLE, filename)
            .putExtra(Intent.EXTRA_LOCAL_ONLY, true);
        try {
            startActivityForResult(call, intent, "documentSelected");
        } catch (RuntimeException ex) {
            call.reject("Could not open the document picker");
        }
    }

    @ActivityCallback
    private void documentSelected(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }

        Uri uri = result.getData() == null ? null : result.getData().getData();
        if (uri == null) {
            call.reject("No document selected");
            return;
        }

        getBridge().execute(() -> {
            try (OutputStream stream = getContext().getContentResolver().openOutputStream(uri, "wt")) {
                if (stream == null) throw new IOException("Unable to open document");
                BackupDocument.write(stream, call.getString("content", ""));
            } catch (IOException | RuntimeException ex) {
                call.reject("Could not write the backup");
                return;
            }
            call.resolve(new JSObject().put("saved", true));
        });
    }
}
