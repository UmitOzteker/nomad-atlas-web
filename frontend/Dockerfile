# 1) Derleme: React uygulaması statik dosyalara dönüştürülür
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Canlıda API aynı adresin /api yolundadır (Nginx yönlendirir)
ARG VITE_API_URL=/api
ARG VITE_MYMEMORY_EMAIL=
ENV VITE_API_URL=$VITE_API_URL \
    VITE_MYMEMORY_EMAIL=$VITE_MYMEMORY_EMAIL
RUN npm run build

# 2) Sunma: Nginx statik dosyaları verir, /api ve Thymeleaf sayfalarını backend'e iletir
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
