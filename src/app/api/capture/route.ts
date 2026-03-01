import { NextResponse } from 'next/server';
import { captureAudio } from '@/lib/capture_engine';

export async function POST(req: Request) {
    try {
        const { url } = await req.json();

        if (!url) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400 });
        }

        console.log(`[API] Received URL for capture: ${url}`);

        // Execute the capture engine
        const fileUrl = await captureAudio(url);

        return NextResponse.json({
            success: true,
            message: 'Retrieval completed successfully!',
            fileUrl: fileUrl
        }, { status: 200 });

    } catch (error) {
        console.error('[API Error]:', error);
        return NextResponse.json({
            error: error.message || 'Internal Server Error'
        }, { status: 500 });
    }
}
