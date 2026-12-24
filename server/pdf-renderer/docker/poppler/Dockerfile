# Poppler's command-line tools, for PDF page import when they aren't installed locally.
# Build: docker build -t document-builder-poppler server/pdf-renderer/docker/poppler
FROM debian:bookworm-slim

RUN apt-get update \
	&& apt-get install --yes --no-install-recommends poppler-utils \
	&& rm -rf /var/lib/apt/lists/*

WORKDIR /work
