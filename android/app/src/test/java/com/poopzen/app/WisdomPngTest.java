package com.poopzen.app;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.nio.ByteBuffer;
import org.junit.Test;

public class WisdomPngTest {
    private byte[] card(int width, int height) {
        return ByteBuffer.allocate(90)
            .put(new byte[]{(byte) 137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82})
            .putInt(width).putInt(height).array();
    }

    @Test
    public void acceptsTheLocalCardDimensionsAndRejectsOtherHeaders() {
        assertTrue(WisdomPng.hasCardHeader(card(1080, 880)));
        assertFalse(WisdomPng.hasCardHeader(card(900, 880)));
        assertFalse(WisdomPng.hasCardHeader(card(1080, 3200)));
        assertFalse(WisdomPng.hasCardHeader(new byte[90]));
        assertFalse(WisdomPng.hasCardHeader(new byte[8]));
    }
}
