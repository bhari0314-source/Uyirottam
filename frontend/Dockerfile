FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json yarn.lock* ./
RUN if [ -f yarn.lock ]; then yarn install --frozen-lockfile --network-timeout 600000; \
    else yarn install --network-timeout 600000; fi

COPY . .

ENV HOST=0.0.0.0 \
    PORT=3000 \
    BROWSER=none \
    WDS_SOCKET_PORT=0 \
    DISABLE_EMERGENT_OVERLAY=true \
    ENABLE_HEALTH_CHECK=false

EXPOSE 3000
CMD ["yarn", "start"]
