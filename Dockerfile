# Stage 1: Build Angular 22 production bundle
FROM node:26-alpine AS builder
WORKDIR /app

COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn .yarn
RUN node .yarn/releases/yarn-*.cjs install --immutable

COPY . .
RUN node .yarn/releases/yarn-*.cjs build

# Stage 2: Serve via Nginx with /api reverse proxy
FROM nginx:1.27-alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/angular-starter/browser /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
