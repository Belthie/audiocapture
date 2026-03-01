import { chromium } from '@playwright/test';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

export async function captureAudio(url: string): Promise<string> {
    const downloadDir = path.join(process.cwd(), 'public', 'downloads');
    if (!fs.existsSync(downloadDir)) {
        fs.mkdirSync(downloadDir, { recursive: true });
    }

    const timestamp = Date.now();
    const outputFileName = `capture_${timestamp}.mp3`;
    const outputPath = path.join(downloadDir, outputFileName);
    const publicPath = `/downloads/${outputFileName}`;

    console.log(`[CaptureEngine] Starting capture for ${url}`);

    const browser = await chromium.launch({
        headless: true,
        args: ['--autoplay-policy=no-user-gesture-required']
    });
    const page = await browser.newPage();

    let directAudioUrl = null;

    // 1. Silent Scrape attempt
    page.on('response', (response: any) => {
        const contentType = response.headers()['content-type'] || '';
        if (contentType.includes('audio/mpeg') || response.url().endsWith('.mp3')) {
            directAudioUrl = response.url();
            console.log(`[CaptureEngine] Silent Scrape hit! Found audio URL: ${directAudioUrl}`);
        }
    });

    try {
        console.log('[CaptureEngine] Navigating to page...');
        await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
    } catch (err: any) {
        console.warn('[CaptureEngine] Navigation timeout or error, proceeding anyway.', err.message);
    }

    // Wait a little bit extra for dynamic audio loading
    await new Promise(r => setTimeout(r, 2000));

    if (directAudioUrl) {
        // Download it directly
        console.log('[CaptureEngine] Downloading audio file directly...');
        const res = await fetch(directAudioUrl);
        const buffer = await res.arrayBuffer();
        fs.writeFileSync(outputPath, Buffer.from(buffer));
        await browser.close();
        console.log('[CaptureEngine] Direct download complete.');
        return publicPath;
    }

    // 2. Fallback: Browser Virtual Frame
    console.log('[CaptureEngine] No direct audio found. Falling back to Virtual Frame recording.');

    // Try to find a play button
    const playButton = page.locator('button[aria-label*="Play" i], button[title*="Play" i], button:has-text("Play"), button:has-text("▶")').first();

    if (await playButton.count() > 0) {
        console.log('[CaptureEngine] Play button located. Preparing FFmpeg...');

        // Start FFmpeg to record PulseAudio
        // -f pulse -i default grabs the system audio (works in xvfb + pulseaudio docker environment)
        // -c:a libmp3lame -b:a 192k converts to 192kbps MP3
        const ffmpeg = spawn('ffmpeg', [
            '-y',
            '-f', 'pulse',
            '-i', 'default',
            '-c:a', 'libmp3lame',
            '-b:a', '192k',
            outputPath
        ]);

        ffmpeg.stderr.on('data', (d: any) => {
            // Optional: console.log(`[FFmpeg] ${d.toString().trim()}`);
        });

        // Give ffmpeg a second to spin up
        await new Promise(r => setTimeout(r, 1000));

        console.log('[CaptureEngine] Clicking Play button...');
        await playButton.click().catch(() => console.log('[CaptureEngine] Play button click failed.'));

        // Wait until audio finishes playing, with a timeout of 2 minutes
        console.log('[CaptureEngine] Waiting for audio signal to end...');
        let totalChecks = 0;
        const maxChecks = 120; // 120 * 1s = 2 minutes

        while (totalChecks < maxChecks) {
            await new Promise(r => setTimeout(r, 1000));
            totalChecks++;

            // Check if any audio/video element is currently playing
            const isPlaying = await page.evaluate(() => {
                const media = Array.from(document.querySelectorAll('audio, video')) as HTMLMediaElement[];
                if (media.length === 0) return true; // If no media tags, something custom might be playing, wait max time or assume it's still playing
                return media.some(m => !m.paused && !m.ended);
            }).catch(() => false);

            if (!isPlaying) {
                console.log('[CaptureEngine] Audio playback has ended.');
                break;
            }
        }

        console.log('[CaptureEngine] Stopping FFmpeg process...');
        ffmpeg.stdin.write('q'); // Tell ffmpeg to quit gracefully

        // Wait for ffmpeg to exit
        await new Promise(resolve => ffmpeg.on('close', resolve));

        await browser.close();
        console.log(`[CaptureEngine] Recording saved to ${outputPath}`);
        return publicPath;

    } else {
        console.log('[CaptureEngine] Could not locate a play button. Aborting.');
        await browser.close();
        throw new Error('No audio/mpeg found and no play button available.');
    }
}
