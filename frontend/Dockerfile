# syntax=docker/dockerfile:1

FROM node:18-alpine AS build
WORKDIR /app
ENV CI=true

COPY frontend/package*.json ./
COPY frontend/ .

# Build-time API URL (can be /api when behind same-origin proxy)
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

RUN npm install \
 && npm run build

FROM nginx:alpine AS runtime

# Copy nginx config with SPA fallback and API proxy
COPY frontend/nginx/default.conf /etc/nginx/conf.d/default.conf

# Copy built assets
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

