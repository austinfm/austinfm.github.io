#!/bin/bash
# Build the site into _site using the al-folio container image.
#   apptainer pull alfolio.sif docker://amirpourmand/al-folio:latest
set -euo pipefail
cd "$(dirname "$0")/.."
SIF=${ALFOLIO_SIF:?set ALFOLIO_SIF to the path of the al-folio .sif image}
apptainer exec --bind "$PWD" --pwd "$PWD" --env JEKYLL_ENV=production "$SIF" bundle exec jekyll build
