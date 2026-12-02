
import { NextResponse } from "next/server";

type ChatMessage = {
    role: "user" | "model";
    text: string;
};

export async function POST(request: Request) {
    try {
        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { error: "Gemini API key is missing" },
                { status: 500 }
            );
        }

        const { message, history } = await request.json();

        if (!message || typeof message !== "string") {
            return NextResponse.json(
                { error: "Please provide a message" },
                { status: 400 }
            );
        }

        const conversationHistory: ChatMessage[] = Array.isArray(history)
            ? history
                .filter(
                    (item: any) =>
                        (item.role === "user" || item.role === "model") &&
                        typeof item.text === "string"
                )
                .slice(-20)
            : [];

        const contents = [
            ...conversationHistory.map((item) => ({
                role: item.role,
                parts: [{ text: item.text }],
            })),
            {
                role: "user",
                parts: [{ text: message }],
            },
        ];

        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey,
                },
                body: JSON.stringify({
                    systemInstruction: {
                        parts: [
                            {
                                text: "You are a friendly, helpful voice assistant. Remember the previous messages in the conversation and use them to understand follow-up questions. Answer naturally and conversationally. Keep responses concise and easy to understand when spoken aloud.",
                            },
                        ],
                    },
                    contents,
                }),
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("Gemini API error:", data);

            return NextResponse.json(
                { error: "Gemini response generation failed" },
                { status: response.status }
            );
        }

        const reply =
            data.candidates?.[0]?.content?.parts
                ?.map((part: { text?: string }) => part.text || "")
                .join("")
                .trim() || "";

        if (!reply) {
            return NextResponse.json(
                { error: "Gemini returned an empty response" },
                { status: 500 }
            );
        }

        return NextResponse.json({ reply });
    } catch (error) {
        console.error("Chat API error:", error);

        return NextResponse.json(
            { error: "Something went wrong generating the AI response" },
            { status: 500 }
        );
    }
}
