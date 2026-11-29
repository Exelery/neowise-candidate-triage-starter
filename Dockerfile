FROM node:24-alpine

WORKDIR /app
COPY server.mjs mock-ai.mjs index.html triage.test.mjs ./

USER node
ENV HOST=0.0.0.0
EXPOSE 3000

CMD ["node", "server.mjs"]
