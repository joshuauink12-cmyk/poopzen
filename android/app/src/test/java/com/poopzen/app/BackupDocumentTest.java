package com.poopzen.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertThrows;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import org.junit.Test;

public class BackupDocumentTest {
    @Test
    public void restrictsBackupFilenamesAndSetsTheCorrectMimeType() {
        assertEquals("application/json", BackupDocument.mimeType("poopzen-2026-12-09.json"));
        assertEquals("text/csv", BackupDocument.mimeType("poopzen-2026-12-09.csv"));
        assertThrows(IllegalArgumentException.class, () -> BackupDocument.mimeType("../poopzen-2026-12-09.json"));
        assertThrows(IllegalArgumentException.class, () -> BackupDocument.mimeType("poopzen-2026-12-09.txt"));
    }

    @Test
    public void preservesUtf8AndTheCsvByteOrderMark() throws Exception {
        String content = "\uFEFF\"Meditación\",\"áéíóú\"\r\n";
        var stream = new ByteArrayOutputStream();
        BackupDocument.write(stream, content);
        assertEquals(content, stream.toString(StandardCharsets.UTF_8.name()));
    }
}
