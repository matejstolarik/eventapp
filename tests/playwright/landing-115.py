"""Task 115: decode the QR codes and compare with the template (pictures from landing-115.mjs)."""
import sys
from pathlib import Path

import cv2

out = Path(sys.argv[1] if len(sys.argv) > 1 else 'test-results/landing-115')
for f in sorted(out.glob('qr-*.png')):
    print(f.name, '->', cv2.QRCodeDetector().detectAndDecode(cv2.imread(str(f)))[0] or 'NOT DECODED')
for f in sorted(out.glob('new-*.png')):
    a, b = cv2.imread(str(f)), cv2.imread(str(f).replace('new-', 'tpl-'))
    same = a.shape == b.shape
    d = cv2.absdiff(a, b).max(axis=2) if same else None
    print(f.name, a.shape[:2], b.shape[:2], f'max diff {d.max()}, pixels over 8: {(d > 8).sum()}' if same else 'DIFFERENT SIZE')
