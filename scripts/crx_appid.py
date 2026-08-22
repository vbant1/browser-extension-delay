#!/usr/bin/env python3
"""Print the CRX app id (extension id) derived from a PEM public key.

Usage: scripts/crx_appid.py crx_test.pem
"""
import base64
import hashlib
import sys
from pathlib import Path


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    pem = Path(sys.argv[1]).read_bytes()
    # Extract DER public key from PEM.
    body = b''.join(
        line for line in pem.splitlines() if b'-----' not in line
    )
    der = base64.b64decode(body)
    # Chromium app id = first 32 hex chars of SHA256 of the DER SPKI, mapped to a-p.
    digest = hashlib.sha256(der).hexdigest()[:32]
    app_id = ''.join(chr(ord('a') + int(ch, 16)) for ch in digest)
    print(app_id)


if __name__ == '__main__':
    main()
