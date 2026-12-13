"""Generate TopicTube PNG icons with no dependencies: python3 scripts/make_icons.py"""
import struct, zlib, os

def png(size, path):
    s = size
    r = s * 0.22  # corner radius
    rows = []
    for y in range(s):
        row = bytearray([0])
        for x in range(s):
            px, py = x + 0.5, y + 0.5
            # rounded-rect coverage
            dx = max(r - px, px - (s - r), 0)
            dy = max(r - py, py - (s - r), 0)
            inside = (dx * dx + dy * dy) <= r * r
            if not inside:
                row += bytes([0, 0, 0, 0]); continue
            # white play triangle
            u, v = px / s, py / s
            tri = u >= 0.36 and u <= 0.72 and abs(v - 0.5) <= (0.72 - u) * 0.62
            if tri:
                row += bytes([255, 255, 255, 255])
            else:
                row += bytes([229, 50, 45, 255])
        rows.append(bytes(row))
    raw = b"".join(rows)
    def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", s, s, 8, 6, 0, 0, 0)) \
        + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    open(path, "wb").write(data)

out = os.path.join(os.path.dirname(__file__), "..", "icons")
for n in (16, 32, 48, 128):
    png(n, os.path.join(out, f"icon{n}.png"))
print("ok")
