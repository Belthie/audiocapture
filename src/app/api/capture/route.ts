import { NextResponse } from 'next/server';
import { captureAudio } from '@/lib/capture_engine';

// CORS Headers to allow requests from your One.com domain
const corsHeaders = {
    'Access-Control-Allow-Origin': '*', // You can change '*' to 'http://mellemstrand.net' later for extra security
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Handle OPTIONS request for CORS preflight
export async function OPTIONS(req: Request) {
    return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(req: Request) {
    try {
        const { url } = await req.json();

        if (!url) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400, headers: corsHeaders });
        }

        console.log(`[API] Received URL for capture: ${url}`);

        // Execute the capture engine
        const fileUrl = await captureAudio(url);

        return NextResponse.json({
            success: true,
            message: 'Retrieval completed successfully!',
            fileUrl: fileUrl
        }, { status: 200, headers: corsHeaders });

    } catch (error: any) {
        console.error('[API Error]:', error);
        return NextResponse.json({
            error: error.message || 'Internal Server Error'
        }, { status: 500, headers: corsHeaders });
    }
}
