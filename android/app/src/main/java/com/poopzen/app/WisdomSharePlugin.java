package com.poopzen.app;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.concurrent.TimeUnit;

@CapacitorPlugin(name = "WisdomShare")
public class WisdomSharePlugin extends Plugin {
    @PluginMethod
    public void share(PluginCall call) {
        String png = call.getString("png");
        if (png == null || png.length() > 8_000_000) {
            call.reject("Missing or oversized card");
            return;
        }

        File card = null;
        final Intent chooser;
        try {
            byte[] data = Base64.decode(png, Base64.NO_WRAP);
            if (!WisdomPng.hasCardHeader(data)) {
                call.reject("Invalid card image");
                return;
            }
            File directory = new File(getContext().getCacheDir(), "wisdom-shares");
            if (!directory.mkdirs() && !directory.isDirectory()) throw new IOException("Cannot create card directory");
            clearOldCards(directory);
            card = File.createTempFile("poopzen-wisdom-", ".png", directory);
            try (FileOutputStream stream = new FileOutputStream(card)) {
                stream.write(data);
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".wisdomshare", card);
            Intent send = new Intent(Intent.ACTION_SEND).setType("image/png");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.setClipData(ClipData.newRawUri("PoopZen", uri));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            chooser = Intent.createChooser(send, null);
        } catch (IOException | RuntimeException error) {
            if (card != null) card.delete();
            call.reject("Could not prepare card");
            return;
        }

        File shared = card;
        getActivity().runOnUiThread(() -> {
            try {
                getActivity().startActivity(chooser);
                call.resolve();
            } catch (RuntimeException error) {
                shared.delete();
                call.reject("Could not open share sheet");
            }
        });
    }

    private static void clearOldCards(File directory) {
        File[] files = directory.listFiles();
        if (files == null) return;
        long cutoff = System.currentTimeMillis() - TimeUnit.DAYS.toMillis(1);
        for (File file : files) {
            if (file.getName().startsWith("poopzen-wisdom-") && file.lastModified() < cutoff) file.delete();
        }
    }
}
