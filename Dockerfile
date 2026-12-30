# syntax=docker/dockerfile:1.7
# Rogue RPS: a static game on an unprivileged, read-only nginx.
# The base image is pinned by digest; bump it deliberately.
FROM docker.io/nginxinc/nginx-unprivileged:1.27-alpine@sha256:65e3e85dbaed8ba248841d9d58a899b6197106c23cb0ff1a132b7bfe0547e4c0

LABEL org.opencontainers.image.title="rogue-rps" \
      org.opencontainers.image.description="Roguelike rock-paper-scissors deck-builder" \
      org.opencontainers.image.source="https://github.com/mhndhayek/rogue-rps"

USER root
# Drop the stock site and config. Content is root-owned, so nginx can only read it.
RUN rm -rf /usr/share/nginx/html/* /etc/nginx/conf.d/*
COPY --chown=root:root --chmod=0444 docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=root:root public/ /usr/share/nginx/html/
RUN find /usr/share/nginx/html -type d -exec chmod 0555 {} + \
 && find /usr/share/nginx/html -type f -exec chmod 0444 {} +
USER 101
RUN nginx -t

EXPOSE 8080
STOPSIGNAL SIGQUIT
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
