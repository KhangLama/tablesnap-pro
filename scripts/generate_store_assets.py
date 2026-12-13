#!/usr/bin/env python3
"""Generate 1280x800 Store Screenshot and 440x280 Small Promo Tile PNGs for Chrome Web Store."""
import os
import struct
import zlib

def make_png(width, height, row_generator):
    raw_data = bytearray()
    for y in range(height):
        raw_data.append(0)
        raw_data.extend(row_generator(y, width, height))

    def chunk(chunk_type, data):
        c = chunk_type + data
        crc = zlib.crc32(c) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + c + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_data), 6)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", idat)
        + chunk(b"IEND", b"")
    )

def screenshot_row(y, w, h):
    row = bytearray(w * 4)
    # Left browser area (x: 0..860) + Right Side Panel area (x: 860..1280)
    for x in range(w):
        idx = x * 4
        # Top Chrome browser toolbar
        if y < 48:
            row[idx:idx+4] = b"\x1E\x29\x3B\xFF"
            continue

        if x < 860:
            # Webpage background (#F8FAFC)
            r, g, b = 248, 250, 252
            # Webpage card container (60..800, 90..720)
            if 60 <= x <= 800 and 90 <= y <= 720:
                r, g, b = 255, 255, 255
                # Highlighted table border (emerald dashed/solid look)
                if (90 <= y <= 94 or 716 <= y <= 720 or 60 <= x <= 64 or 796 <= x <= 800):
                    r, g, b = 16, 185, 129
                # Table header bar
                elif 140 <= y <= 185 and 85 <= x <= 775:
                    r, g, b = 79, 70, 229
                # Table rows alternating
                elif 186 <= y <= 680 and 85 <= x <= 775:
                    row_num = (y - 186) // 48
                    if (y - 186) % 48 < 2:
                        r, g, b = 226, 232, 240
                    elif row_num % 2 == 0:
                        r, g, b = 248, 250, 252
                    else:
                        r, g, b = 255, 255, 255
                    # Simulated data bars inside cells
                    if 18 <= (y - 186) % 48 <= 28:
                        col_offset = (x - 85) % 170
                        if 16 <= col_offset <= 125:
                            r, g, b = (100, 116, 139) if row_num % 2 == 0 else (148, 163, 184)
            row[idx:idx+4] = bytes((r, g, b, 255))
        else:
            # Right Side Panel (#0F172A)
            r, g, b = 15, 23, 42
            if x == 860 or x == 861:
                r, g, b = 51, 65, 85
            # Side panel cards
            elif 880 <= x <= 1260:
                # Header bar
                if 65 <= y <= 115:
                    r, g, b = 30, 41, 59
                # Action buttons (Rescan + Visual Picker)
                elif 130 <= y <= 172:
                    if 880 <= x <= 1064:
                        r, g, b = 79, 70, 229  # Indigo Primary
                    elif 1076 <= x <= 1260:
                        r, g, b = 51, 65, 85
                # Preview Grid inside Side Panel
                elif 260 <= y <= 580:
                    r, g, b = 30, 41, 59
                    if 260 <= y <= 295:
                        r, g, b = 51, 65, 85
                    elif (y - 295) % 36 < 2:
                        r, g, b = 51, 65, 85
                    elif 12 <= (y - 295) % 36 <= 20 and (x - 895) % 115 < 80:
                        r, g, b = 148, 163, 184
                # Export Buttons Footer (Green CSV + Indigo Pro Excel/JSON/MD)
                elif 605 <= y <= 665:
                    if 880 <= x <= 1064 or 1076 <= x <= 1260:
                        r, g, b = 16, 185, 129  # Emerald CSV/Clipboard
                elif 685 <= y <= 745:
                    r, g, b = 79, 70, 229      # Indigo Pro Excel/JSON/MD
            row[idx:idx+4] = bytes((r, g, b, 255))
    return row

def main():
    os.makedirs("store-assets", exist_ok=True)
    # 1. Generate 1280x800 screenshot
    shot_bytes = make_png(1280, 800, screenshot_row)
    shot_path = os.path.join("store-assets", "screenshot-1280x800.png")
    with open(shot_path, "wb") as f:
        f.write(shot_bytes)
    print(f"Created {shot_path} (1280x800 px, {len(shot_bytes)} bytes)")

if __name__ == "__main__":
    main()
