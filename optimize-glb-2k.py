#!/usr/bin/env python3
"""Shrink FISHING SURVIVAL character GLBs: 4K textures -> 2K.
- Normal maps: resize to 2048, keep PNG (lossless -- JPEG artifacts would
  corrupt normals and show as shading noise).
- Base color / metallic-roughness: resize to 2048, re-encode as JPEG q88.
- Geometry untouched. Originals are backed up to *-4k-orig.glb first.
Verified: Boy 38.7 MB (37.2 MB images) + Cat 34.9 MB (32.8 MB images);
geometry is only 1.3 / 1.9 MB, so Draco would not help -- textures are
the whole problem (Dell, 2026-12-05)."""
import struct, json, shutil, os
from io import BytesIO
from PIL import Image

FILES = {
    'Meshy_AI_model_20261205_animate.glb': {0: 'normal'},   # image idx -> role
    'white-cat.glb': {0: 'normal'},
}

def pad4(b: bytes, pad_byte: bytes = b'\x00') -> bytes:
    return b + pad_byte * ((4 - len(b) % 4) % 4)

def process(fname: str):
    # backup
    backup = fname.replace('.glb', '-4k-orig.glb')
    if not os.path.exists(backup):
        shutil.copy2(fname, backup)
        print(f'{fname}: backup -> {backup}')
    with open(fname, 'rb') as fh:
        data = fh.read()
    clen, ctype = struct.unpack('<II', data[12:20])
    js = json.loads(data[20:20 + clen])
    off = 20 + clen
    blen, btype = struct.unpack('<II', data[off:off + 8])
    binstart = off + 8
    bindata = data[binstart:binstart + blen]

    # new bytes per bufferView index (None = keep original)
    new_bv_bytes = {}
    for ii, im in enumerate(js.get('images', [])):
        bv_idx = im['bufferView']
        bv = js['bufferViews'][bv_idx]
        raw = bindata[bv.get('byteOffset', 0): bv.get('byteOffset', 0) + bv['byteLength']]
        img = Image.open(BytesIO(raw))
        w, h = img.size
        role = FILES[fname].get(ii, 'color')
        if max(w, h) > 2048:
            img = img.resize((2048, 2048) if w == h else (2048, int(h * 2048 / w)), Image.LANCZOS)
        buf = BytesIO()
        if role == 'normal':
            img.save(buf, 'PNG', optimize=True)
            im['mimeType'] = 'image/png'
        else:
            img.convert('RGB').save(buf, 'JPEG', quality=88, optimize=True)
            im['mimeType'] = 'image/jpeg'
        new_bv_bytes[bv_idx] = buf.getvalue()
        print(f'  image {ii} {im.get("name")} {w}x{h} {role}: {len(raw)/1e6:.1f} MB -> {len(buf.getvalue())/1e6:.1f} MB ({im["mimeType"]})')

    # rebuild BIN chunk in bufferView order (4-byte aligned per view)
    new_bin = bytearray()
    orig_js = json.loads(data[20:20 + clen])
    for bvi, bv in enumerate(js['bufferViews']):
        while len(new_bin) % 4:
            new_bin.append(0)
        bv['byteOffset'] = len(new_bin)
        if bvi in new_bv_bytes:
            chunk = new_bv_bytes[bvi]
        else:
            ob = orig_js['bufferViews'][bvi]
            chunk = bindata[ob.get('byteOffset', 0): ob.get('byteOffset', 0) + ob['byteLength']]
        new_bin.extend(chunk)
        bv['byteLength'] = len(chunk)
    js['buffers'][0]['byteLength'] = len(new_bin)

    json_bytes = pad4(json.dumps(js, separators=(',', ':')).encode('utf-8'), b' ')
    bin_bytes = pad4(bytes(new_bin))
    total = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
    out = struct.pack('<III', 0x46546C67, 2, total)
    out += struct.pack('<II', len(json_bytes), 0x4E4F534A) + json_bytes
    out += struct.pack('<II', len(bin_bytes), 0x004E4942) + bin_bytes
    with open(fname, 'wb') as fh:
        fh.write(out)
    print(f'{fname}: {len(data)/1e6:.1f} MB -> {len(out)/1e6:.1f} MB')

if __name__ == '__main__':
    for f in FILES:
        process(f)
