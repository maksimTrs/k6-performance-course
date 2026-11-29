#!/usr/bin/env bash
# Creates a SELF-SIGNED certificate for the helper server (lesson 8.11).
# Self-signed = no certificate authority vouches for it, so every TLS client
# refuses it by default. That refusal is exactly what the lesson shows.
# The key is generated locally and is git-ignored. Never commit a private key.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p certs
openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
  -keyout certs/server.key -out certs/server.crt \
  -subj "/CN=localhost/O=k6 course helper" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" 2>/dev/null
echo "created certs/server.crt and certs/server.key"
openssl x509 -in certs/server.crt -noout -subject -issuer -dates
