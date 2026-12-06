FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY packages/game-core/package.json packages/game-core/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
RUN npm install --workspace=@connect4/server --include-workspace-root
COPY packages packages
COPY apps/server apps/server
ENV PORT=3001
EXPOSE 3001
CMD ["npx", "tsx", "apps/server/src/index.ts"]
