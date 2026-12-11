# ═══════════════════════════════════════════
# Imagen base
# ═══════════════════════════════════════════
FROM node:22-slim

# Metadatos
LABEL maintainer="datos_prisma"
LABEL description="Sistema de inventario Nicaragua"

# Dependencias del sistema (openssl requerido por Prisma)
RUN apt-get update -y \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copiar manifests primero (para cache de capas)
COPY package*.json ./
COPY tsconfig.json ./
COPY prisma7.config.ts ./
COPY prisma ./prisma

# Instalar dependencias (incluye devDeps: tsx, prisma7, typescript)
RUN npm install --no-audit --no-fund

# Copiar el resto del código
COPY src ./src
COPY public ./public

# Generar cliente Prisma (necesario antes de arrancar)
RUN npx prisma7 generate

# Puerto
EXPOSE 3000

# Healthcheck integrado
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

# Comando de arranque
CMD ["npx", "tsx", "src/server.ts"]