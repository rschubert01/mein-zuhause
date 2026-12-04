#!/usr/bin/env bash
# Startet einen einfachen Webserver auf Port 8080 für das Spiel.
cd "$(dirname "$0")"
exec nix run nixpkgs#python3 -- -m http.server 8080 --bind 0.0.0.0
