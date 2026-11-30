# Backend API image
FROM node:20-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install only production dependencies (layer cached until package files change)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# uploads/ and logs/ are mounted as named volumes; create them owned by the non-root user
RUN mkdir -p uploads logs && chown -R node:node uploads logs

# Never run as root inside the container
USER node

EXPOSE 5000

# Docker marks the container healthy only when GET /health returns 200 (API + DB up)
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-5000}/health" > /dev/null || exit 1

CMD ["node", "server.js"]
