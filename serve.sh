#!/bin/bash
# Serve Pulau Pancing locally (module scripts + GLB need http, not file://)
cd "$(dirname "$0")"
python3 -m http.server 8901
