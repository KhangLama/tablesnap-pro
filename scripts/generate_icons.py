#!/usr/bin/env python3
"""Generate real PNG icon files (16x16, 48x48, 128x128) without external dependencies."""
import os
import struct
import zlib

def make_png(width, height, rgba_func):
    raw_data = bytearray()
    for y in range(height):
        raw_data.append(0)  # Filter type 0 (None)
        for x in range(width):
            r, g, b, a = rgba_func(x, y, width, height)
            raw_data.extend((r, g, b, a))

    def chunk(chunk_type, data):
        c = chunk_type + data
        crc = zlib.crc32(c) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + c + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_data), 9)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", idat)
        + chunk(b"IEND", b"")
    )

def draw_tablesnap_icon(x, y, w, h):
    # Normalized coordinates [0, 1]
    nx = (x + 0.5) / w
    ny = (y + 0.5) / h

    # Rounded square mask
    margin = 0.06
    radius = 0.22
    if nx < margin or nx > 1 - margin or ny < margin or ny > 1 - margin:
        return (0, 0, 0, 0)

    # Check corner distance
    cx = max(margin + radius - nx, 0, nx - (1 - margin - radius))
    cy = max(margin + radius - ny, 0, ny - (1 - margin - radius))
    dist = (cx * cx + cy * cy) ** 0.5
    if dist > radius:
        return (0, 0, 0, 0)

    # Gradient background: Indigo (#4F46E5) to Emerald/Cyan (#06B6D4)
    t = (nx + ny) * 0.5
    bg_r = int(79 * (1 - t) + 14 * t)
    bg_g = int(70 * (1 - t) + 165 * t)
    bg_b = int(229 * (1 - t) + 233 * t)

    # Draw inner table grid icon in white
    gx0, gx1 = 0.22, 0.78
    gy0, gy1 = 0.22, 0.78
    if gx0 <= nx <= gx1 and gy0 <= ny <= gy1:
        # Table header bar (top row)
        if gy0 <= ny <= 0.37:
            return (255, 255, 255, 255)
        # Table outer border & inner grid lines
        border = max(0.045, 1.2 / w)
        in_v_border = (
            abs(nx - gx0) < border
            or abs(nx - gx1) < border
            or abs(nx - 0.50) < border * 0.85
        )
        in_h_border = (
            abs(ny - gy1) < border
            or abs(ny - 0.51) < border * 0.85
            or abs(ny - 0.65) < border * 0.85
        )
        if in_v_border or in_h_border:
            return (255, 255, 255, 245)
        # Subtle cell fill
        return (int(bg_r * 0.8 + 50), int(bg_g * 0.8 + 50), int(bg_b * 0.8 + 50), 255)

    return (bg_r, bg_g, bg_b, 255)

def main():
    os.makedirs("icons", exist_ok=True)
    for size in (16, 48, 128):
        png_bytes = make_png(size, size, draw_tablesnap_icon)
        out_path = os.path.join("icons", f"icon-{size}.png")
        with open(out_path, "wb") as f:
            f.write(png_bytes)
        print(f"Generated {out_path} ({size}x{size} px, {len(png_bytes)} bytes)")

if __name__ == "__main__":
    main()
