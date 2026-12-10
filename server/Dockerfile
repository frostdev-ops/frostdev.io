# The Glaze Looks gallery server (server/gallery.mjs). Built by ops/deploy-gallery.sh from a staged context with this
# layout: gallery.mjs, package*.json (server's dependencies), scripts/looks.mjs (the shared checks), vendor/glaze (Glaze's pinned
# decoder) and src/data/looks (the curated entries, for uniqueness and neighbours: rebuild after changing them).
# It runs on the host's network listening on 127.0.0.1 only, behind nginx on the same host, which puts the visitor's
# address in X-Real-IP; the proxy reaches it from 127.0.0.1, the only peer whose X-Real-IP counts (TRUSTED_PROXIES'
# default). Secrets come from a file the owner keeps on the server, never from this repository:
#   docker run -d --name glaze-gallery --restart unless-stopped --network host -v glaze-gallery:/data \
#     --env-file /etc/glaze-gallery.env glaze-gallery
# /etc/glaze-gallery.env (mode 600): OPENROUTER_API_KEY=…, and optionally DECISION_MODEL, ESCALATION_MODEL,
# REVIEWS_PER_DAY, MAIL_URL=smtps://…, MAIL_FROM, MAIL_TO, and BLOCKLIST_KEY (the owner's public key for the mod
# blocklist; it is public), CRUCIBLE_ADMIN_SECRET (HQ's Crucible view, the value in /etc/crucible.env) and optionally
# CRUCIBLE_ADMIN_URL, and HQ_MEMBERS (accounts that see only some of HQ: docs/hq.md, Members). docs/looks-gallery.md and
# docs/hq.md have the rest, including optional GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in that private env file.
# HQ_OWNER_EMAILS: the owner's Google account(s), each also in ADMIN_EMAILS; only they see and may use HQ's Kiln AI
# section (the public model and test questions). Unset, nobody does; other admins get a plain 404.
# Kiln AI (server/docs-chat.mjs, docs/public-pages.md) uses the same OPENROUTER_API_KEY; all its settings are optional:
# DOCS_CHAT (on), DOCS_CHAT_PROVIDER (openrouter | cloudflare), DOCS_CHAT_MODEL (z-ai/glm-5.3-flash; on cloudflare
# @cf/zai-org/glm-5.3-flash), DOCS_CHAT_MODELS (provider:model,…: the pinned list HQ shows first), CLOUDFLARE_AI_TOKEN and
# CLOUDFLARE_ACCOUNT_ID (Workers AI: an API token with Workers AI Read and Edit; without both Cloudflare is unavailable),
# DOCS_CHAT_OPENROUTER_DAILY_USD (3), DOCS_CHAT_CLOUDFLARE_DAILY_USD (1), DOCS_CHAT_EFFORT (low), DOCS_CHAT_PER_DAY (50),
# DOCS_CHAT_QUESTIONS_PER_DAY (1500), DOCS_CHAT_DAILY_USD (3), DOCS_CHAT_MAX_CHARS (600), DOCS_CHAT_MAX_TURNS (10),
# DOCS_CHAT_HISTORY (6), DOCS_CHAT_MAX_TOKENS (1500), DOCS_CHAT_THINKING_TOKENS (8000), DOCS_CHAT_TIMEOUT (60000),
# DOCS_CHAT_CONTEXT_CHARS (14000) and DOCS_SOURCE (https://frostdev.io, where it fetches the docs' corpus files). The env's
# provider and model are only the first default: the owner can change the public model in HQ (kept in the database).
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --omit=optional --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY gallery.mjs mod-shell.mjs ./
COPY gallery-admin.mjs security-requests.mjs ./
COPY hq-access.mjs ./
COPY hq-runner.mjs hetzner.mjs runner-cloud-init.mjs runner-reap.mjs ./
COPY glaze-reports.mjs ./
COPY requests.mjs request-decisions.mjs ./
COPY kiln-status.mjs ./
COPY docs-chat.mjs ./
COPY admin admin/
COPY scripts/looks.mjs scripts/
COPY vendor/glaze vendor/glaze/
COPY src/data/looks src/data/looks/
RUN mkdir /data && chown node /data
USER node
ENV HOST=127.0.0.1 PORT=8788 DB=/data/gallery.db IP_HEADER=x-real-ip SITE_ORIGIN=https://frostdev.io NODE_OPTIONS=--disable-warning=ExperimentalWarning
EXPOSE 8788
VOLUME /data
CMD ["node", "gallery.mjs"]
