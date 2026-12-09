package com.poopzen.app;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

final class BackupDocument {
    private BackupDocument() {}

    static String mimeType(String filename) {
        if (filename == null || !filename.matches("poopzen-\\d{4}-\\d{2}-\\d{2}\\.(json|csv)")) {
            throw new IllegalArgumentException("Invalid backup filename");
        }
        return filename.endsWith(".json") ? "application/json" : "text/csv";
    }

    static void write(OutputStream stream, String content) throws IOException {
        stream.write(content.getBytes(StandardCharsets.UTF_8));
    }
}
