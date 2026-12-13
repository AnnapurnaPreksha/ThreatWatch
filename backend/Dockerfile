
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev

COPY . .

EXPOSE 3000

CMD ["node", "server.js"]

# - FROM – selects the Node.js base image.
# - WORKDIR – sets the working directory inside the container.
# - COPY – copies package files and application code.
# - npm ci --omit=dev – installs production dependencies.
# - EXPOSE – documents the backend port.
# - CMD – starts your Express server.