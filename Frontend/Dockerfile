ARG NODE_VERSION=25.1.0
FROM node:${NODE_VERSION}-alpine AS build_image

WORKDIR /app/vite-app

COPY package.json ./

RUN npm install

COPY . .

EXPOSE 5173

CMD ["npx", "vite", "--host", "0.0.0.0", "--port", "5173"]
