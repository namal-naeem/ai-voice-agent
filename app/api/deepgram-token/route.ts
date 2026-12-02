
import { NextResponse } from "next/server";
import { DeepgramClient } from "@deepgram/sdk";

export async function GET() {
    const deepgramApiKey = process.env.DEEPGRAM_API_KEY;

    if (!deepgramApiKey) {
        return NextResponse.json(
            { error: "Deepgram API key is missing" },
            { status: 500 }
        );
    }

    try {
        const deepgram = new DeepgramClient({
            apiKey: deepgramApiKey,
        });

        const result = await deepgram.auth.v1.tokens.grant();

        return NextResponse.json({
            token: result.access_token,
        });
    } catch (error) {
        console.error("Deepgram token error:", error);

        return NextResponse.json(
            { error: "Could not generate Deepgram token" },
            { status: 500 }
        );
    }
}
