---
description: Capture audio from a webpage using Playwright and FFmpeg
---
# Audio Capture Workflow

When the user wants to capture audio from a URL, use this workflow.

1. **Understand Inputs**: Identify the target `URL` and the desired `duration` (in seconds) from the user's request. Default duration is 30 seconds if not specified.
2. **Create Capture Script**: Create a temporary script called `scripts/run_capture.js` (or use an existing one if it exists) that uses Playwright to perform the following:
   ```javascript
   const { chromium } = require('@playwright/test');
   const { exec } = require('child_process');

   (async () => {
     const url = process.argv[2];
     const duration = parseInt(process.argv[3]) || 30; // seconds

     console.log(`Starting capture for ${url} for ${duration}s...`);

     const browser = await chromium.launch({ headless: true });
     const page = await browser.newPage();
     
     // 1. Intercept network to find .mp3 or .wav
     let foundDirectAudio = null;
     page.on('response', response => {
       const resUrl = response.url();
       if (resUrl.endsWith('.mp3') || resUrl.endsWith('.wav')) {
         foundDirectAudio = resUrl;
       }
     });

     await page.goto(url, { waitUntil: 'networkidle' });

     // Check if we found a direct link during load
     if (foundDirectAudio) {
       console.log(`Direct audio link found: ${foundDirectAudio}`);
       // Download or just exit with the link depending on user needs
       await browser.close();
       process.exit(0);
     }

     // 2. Fallback: Find a play button
     console.log('No direct link found. Searching for play button...');
     const playButton = page.locator('button', { hasText: /play/i }).first()
       .or(page.locator('[aria-label="Play"]')).first();
     
     if (await playButton.count() > 0) {
       console.log('Play button found. Starting FFmpeg capture...');
       // Ensure PulseAudio/Xvfb is running (as in Docker) before this script is invoked
       // ffmpeg command to capture pulse audio (default sink)
       const ffmpegProcess = exec(`ffmpeg -y -f pulse -i default -t ${duration} output_capture.wav`);
       
       ffmpegProcess.stdout.on('data', (data) => console.log(`ffmpeg: ${data}`));
       ffmpegProcess.stderr.on('data', (data) => console.error(`ffmpeg: ${data}`));

       await playButton.click();
       console.log(`Waiting for ${duration} seconds while recording...`);
       
       await page.waitForTimeout(duration * 1000);
       console.log('Capture complete.');
     } else {
       console.log('No play button found either. Cannot capture audio.');
     }

     await browser.close();
   })();
   ```
3. **Execute the Script**: Run the script using `node scripts/run_capture.js <URL> <DURATION>`.
4. **Present the Result**: Let the user know the outcome (e.g., if a direct link was found, provide it; if an `output_capture.wav` was generated, inform the user where it is located).
