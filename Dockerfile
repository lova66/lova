FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY backend ./backend
USER node
ENV PORT=8080
EXPOSE 8080
CMD ["node","backend/start.mjs"]
