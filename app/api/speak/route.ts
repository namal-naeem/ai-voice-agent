
import { NextResponse } from "next/server";

export async function POST(request: Request) {
    try {
        const apiKey = process.env.DEEPGRAM_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { error: "Deepgram API key is missing" },
                { status: 500 }
            );
        }

        const { text } = await request.json();

        if (!text || typeof text !== "string") {
            return NextResponse.json(
                { error: "Please provide text to convert into speech" },
                { status: 400 }
            );
        }

        const response = await fetch(
            "https://api.deepgram.com/v1/speak?model=aura-2-thalia-en",
            {
                method: "POST",
                headers: {
                    Authorization: `Token ${apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ text }),
            }
        );

        if (!response.ok) {
            const error = await response.text();

            return NextResponse.json(
                { error: "Deepgram speech generation failed", details: error },
                { status: response.status }
            );
        }

        return new Response(response.body, {
            headers: {
                "Content-Type": "audio/mpeg",
            },
        });
    } catch (error) {
        console.error("TTS error:", error);

        return NextResponse.json(
            { error: "Something went wrong generating speech" },
            { status: 500 }
        );
    }
}
