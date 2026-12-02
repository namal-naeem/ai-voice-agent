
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

        const audio = await request.blob();

        const response = await fetch(
            "https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true",
            {
                method: "POST",
                headers: {
                    Authorization: `Token ${apiKey}`,
                    "Content-Type": audio.type || "audio/webm",
                },
                body: audio,
            }
        );

        const data = await response.json();

        if (!response.ok) {
            return NextResponse.json(
                { error: data.err_msg || "Transcription failed" },
                { status: response.status }
            );
        }

        const transcript =
            data.results?.channels?.[0]?.alternatives?.[0]?.transcript || "";

        return NextResponse.json({ transcript });

    } catch (error) {
        console.error("Transcription error:", error);

        return NextResponse.json(
            { error: "Something went wrong during transcription" },
            { status: 500 }
        );
    }
}
