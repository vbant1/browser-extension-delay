#!/usr/bin/env python3
"""Generate update_manifest.xml (GUpdate protocol) for a CRX hosted on GitHub Pages.

Usage: scripts/gen_update_manifest.py <crx-filename> <base-url> [--out path]
Example: scripts/gen_update_manifest.py browser-extension-delay-0.1.0.crx \\
  https://vbant1.github.io/browser-extension-delay
"""
import hashlib
import sys
from pathlib import Path
import xml.etree.ElementTree as ET


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    flags = {}
    for a in sys.argv[1:]:
        if a.startswith('--'):
            key, _, value = a.lstrip('-').partition('=')
            flags[key] = value
    if len(args) < 2:
        sys.exit(__doc__)
    crx_path = Path(args[0])
    base_url = args[1].rstrip('/')
    out_path = Path(flags.get('out') or 'update_manifest.xml')

    data = crx_path.read_bytes()
    codebase = f"{base_url}/{crx_path.name}"
    version = ''
    # Extract version from filename: ...-<version>.crx
    stem = crx_path.stem.rsplit('-', 1)
    if len(stem) == 2 and all(p.isdigit() for p in stem[1].split('.')):
        version = stem[1]

    root = ET.Element('gupdate', {
        'xmlns': 'http://www.google.com/update2/response',
        'protocol': '2.0',
    })
    app = ET.SubElement(root, 'app', {'appid': 'PLACEHOLDER_APP_ID'})
    ET.SubElement(app, 'updatecheck', {'codebase': codebase, 'version': version})

    tree = ET.ElementTree(root)
    ET.indent(tree, space='  ')
    xml_bytes = ET.tostring(root, encoding='utf-8', xml_declaration=True)
    out_path.write_bytes(xml_bytes)
    sha256 = hashlib.sha256(data).hexdigest()
    print(f'wrote {out_path}')
    print(f'codebase: {codebase}')
    print(f'version:  {version or "(unknown - check filename)"}')
    print(f'sha256:   {sha256}')


if __name__ == '__main__':
    main()
