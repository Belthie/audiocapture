FROM node:20-bullseye

# Install pulseaudio, xvfb, ffmpeg, and other Playwright dependencies
RUN apt-get update && apt-get install -y \
    pulseaudio \
    xvfb \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm install
RUN npx playwright install chromium --with-deps

COPY . .
RUN npm run build

EXPOSE 3000

# Start PulseAudio daemon, Xvfb, and Next.js
CMD ["sh", "-c", "pulseaudio -D --exit-idle-time=-1 && Xvfb :99 -ac -screen 0 1280x1024x24 & export DISPLAY=:99 && npm start"]
