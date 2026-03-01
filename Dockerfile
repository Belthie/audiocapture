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
# Using --system for PulseAudio because Docker runs as root and root cannot run user PulseAudio
CMD ["sh", "-c", "(mkdir -p /var/run/pulse && pulseaudio -D --system --disallow-exit --disable-shm) || true; Xvfb :99 -ac -screen 0 1280x1024x24 & export DISPLAY=:99 && npx next start -H 0.0.0.0 -p ${PORT:-10000}"]
