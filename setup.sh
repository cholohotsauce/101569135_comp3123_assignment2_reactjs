#!/usr/bin/env bash
# One-command start: creates .env with a random JWT secret (first run only), then starts all 4 containers.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  cp .env.example .env
  secret=$(openssl rand -hex 32)
  tmp=$(mktemp)
  sed -e "s/^JWT_SECRET=.*/JWT_SECRET=${secret}/" \
      -e "s/^MONGO_EXPRESS_PASSWORD=.*/MONGO_EXPRESS_PASSWORD=Comp3123Pass/" .env > "$tmp" && mv "$tmp" .env
  echo "Created .env (random JWT_SECRET, mongo-express login admin / Comp3123Pass)"
else
  echo "Using existing .env"
fi

echo "Starting mongo, mongo-express, backend and frontend..."
echo "When you see 'Server started on port 5000', open http://localhost:3000"
docker compose up --build
