package com.poopzen.app;

import java.nio.ByteBuffer;
import java.util.Arrays;

final class WisdomPng {
    private static final byte[] PNG_HEADER = {
        (byte) 137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82
    };

    private WisdomPng() {}

    static boolean hasCardHeader(byte[] bytes) {
        if (bytes.length < 45 || bytes.length > 6_000_000 ||
            !Arrays.equals(PNG_HEADER, Arrays.copyOf(bytes, PNG_HEADER.length))) return false;
        ByteBuffer dimensions = ByteBuffer.wrap(bytes, PNG_HEADER.length, 8);
        int width = dimensions.getInt();
        int height = dimensions.getInt();
        return width == 1080 && height >= 190 && height <= 2400;
    }
}
