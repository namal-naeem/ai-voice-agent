
"use client";

import { useState, useRef } from "react";

type ChatMessage = {
  role: "user" | "model";
  text: string;
};

type Recording = {
  id: number;
  url: string;
  transcript: string;
  transcriptionStatus: "Transcribing" | "Complete" | "Failed";
  aiReply: string;
  aiStatus: "Idle" | "Thinking" | "Ready" | "Failed";
  speechUrl: string | null;
  speechStatus: "Idle" | "Generating" | "Ready" | "Failed";
};

export default function Home() {
  const [status, setStatus] = useState("Idle");
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [history, setHistory] = useState<ChatMessage[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const isBusy =
    status === "Listening" ||
    status === "Processing" ||
    recordings.some(
      (recording) =>
        recording.transcriptionStatus === "Transcribing" ||
        recording.aiStatus === "Thinking" ||
        recording.speechStatus === "Generating"
    );

  function clearConversation() {
    recordings.forEach((recording) => {
      if (recording.url) {
        URL.revokeObjectURL(recording.url);
      }

      if (recording.speechUrl) {
        URL.revokeObjectURL(recording.speechUrl);
      }
    });

    setRecordings([]);
    setHistory([]);
  }

  async function speakTranscript(recordingId: number, text: string) {
    setRecordings((previous) =>
      previous.map((recording) =>
        recording.id === recordingId
          ? { ...recording, speechStatus: "Generating" }
          : recording
      )
    );

    try {
      const response = await fetch("/api/speak", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        throw new Error("Speech generation failed");
      }

      const audioBlob = await response.blob();
      const speechUrl = URL.createObjectURL(audioBlob);

      setRecordings((previous) =>
        previous.map((recording) =>
          recording.id === recordingId
            ? { ...recording, speechUrl, speechStatus: "Ready" }
            : recording
        )
      );
    } catch (error) {
      console.error("Speech error:", error);

      setRecordings((previous) =>
        previous.map((recording) =>
          recording.id === recordingId
            ? { ...recording, speechStatus: "Failed" }
            : recording
        )
      );
    }
  }

  async function askAI(recordingId: number, message: string) {
    setRecordings((previous) =>
      previous.map((recording) =>
        recording.id === recordingId
          ? {
            ...recording,
            aiStatus: "Thinking",
            speechUrl: null,
            speechStatus: "Idle",
          }
          : recording
      )
    );

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          history,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI response failed");
      }

      setHistory((previous) => [
        ...previous,
        { role: "user", text: message },
        { role: "model", text: data.reply },
      ]);

      setRecordings((previous) =>
        previous.map((recording) =>
          recording.id === recordingId
            ? {
              ...recording,
              aiReply: data.reply,
              aiStatus: "Ready",
            }
            : recording
        )
      );

      await speakTranscript(recordingId, data.reply);
    } catch (error) {
      console.error("AI response error:", error);

      setRecordings((previous) =>
        previous.map((recording) =>
          recording.id === recordingId
            ? { ...recording, aiStatus: "Failed" }
            : recording
        )
      );
    }
  }

  async function toggleRecording() {
    if (status === "Listening") {
      mediaRecorderRef.current?.stop();
      setStatus("Processing");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      const recorder = new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        const url = URL.createObjectURL(audioBlob);
        const recordingId = Date.now();

        setRecordings((previous) => [
          ...previous,
          {
            id: recordingId,
            url,
            transcript: "",
            transcriptionStatus: "Transcribing",
            aiReply: "",
            aiStatus: "Idle",
            speechUrl: null,
            speechStatus: "Idle",
          },
        ]);

        stream.getTracks().forEach((track) => track.stop());

        try {
          const response = await fetch("/api/transcribe", {
            method: "POST",
            headers: {
              "Content-Type": audioBlob.type || "audio/webm",
            },
            body: audioBlob,
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "Transcription failed");
          }

          setRecordings((previous) =>
            previous.map((recording) =>
              recording.id === recordingId
                ? {
                  ...recording,
                  transcript: data.transcript,
                  transcriptionStatus: "Complete",
                }
                : recording
            )
          );
        } catch (error) {
          console.error("Transcription error:", error);

          setRecordings((previous) =>
            previous.map((recording) =>
              recording.id === recordingId
                ? {
                  ...recording,
                  transcript: "Could not transcribe this recording.",
                  transcriptionStatus: "Failed",
                }
                : recording
            )
          );
        } finally {
          setStatus("Idle");
        }
      };

      recorder.start();
      setStatus("Listening");
    } catch (error) {
      console.error("Microphone error:", error);
      setStatus("Microphone access denied");
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center p-8">
      <h1 className="text-3xl font-bold mt-12">
        AI Voice Agent
      </h1>

      <p className="text-slate-400 mt-3">
        Your personal AI-powered voice assistant
      </p>

      <div className="mt-16 w-full max-w-2xl bg-slate-900 rounded-2xl p-8 border border-slate-800">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold">Conversation</h2>

            <button
              type="button"
              onClick={clearConversation}
              disabled={isBusy}
              className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-700 transition"
            >
              Clear Conversation
            </button>
          </div>

          <span className="text-sm text-emerald-400">
            {status}
          </span>
        </div>

        <div className="min-h-64 flex flex-col gap-5 text-slate-400">
          {recordings.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              Your conversation will appear here.
            </div>
          ) : (
            recordings.map((recording, index) => (
              <div
                key={recording.id}
                className="bg-slate-800 p-4 rounded-xl"
              >
                <p className="text-white mb-3">
                  Recording {index + 1}
                </p>

                <audio
                  controls
                  src={recording.url}
                  className="w-full"
                />

                <div className="mt-4">
                  <p className="text-white text-sm font-semibold mb-2">
                    Your message
                  </p>

                  <p className="text-slate-300 text-sm">
                    {recording.transcriptionStatus === "Transcribing"
                      ? "Converting speech to text..."
                      : recording.transcript || "No speech detected."}
                  </p>
                </div>

                {recording.transcriptionStatus === "Complete" &&
                  recording.transcript && (
                    <div className="mt-4">
                      <button
                        onClick={() =>
                          askAI(recording.id, recording.transcript)
                        }
                        disabled={recording.aiStatus === "Thinking"}
                        className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition"
                      >
                        {recording.aiStatus === "Thinking"
                          ? "Thinking..."
                          : recording.aiStatus === "Ready"
                            ? "Ask Again"
                            : "✨ Ask AI"}
                      </button>

                      {recording.aiStatus === "Failed" && (
                        <p className="text-red-400 text-sm mt-2">
                          AI response failed. Please try again.
                        </p>
                      )}

                      {recording.aiReply && (
                        <div className="mt-4">
                          <p className="text-white text-sm font-semibold mb-2">
                            AI Response
                          </p>

                          <p className="text-slate-300 text-sm">
                            {recording.aiReply}
                          </p>
                        </div>
                      )}

                      {recording.speechStatus === "Generating" && (
                        <p className="text-blue-400 text-sm mt-3">
                          Generating AI voice...
                        </p>
                      )}

                      {recording.speechStatus === "Failed" && (
                        <p className="text-red-400 text-sm mt-3">
                          Voice generation failed.
                        </p>
                      )}

                      {recording.speechUrl && (
                        <div className="mt-4">
                          <p className="text-white text-sm mb-2">
                            AI Voice Response
                          </p>

                          <audio
                            controls
                            src={recording.speechUrl}
                            className="w-full"
                          />
                        </div>
                      )}
                    </div>
                  )}
              </div>
            ))
          )}
        </div>

        <div className="flex justify-center mt-8">
          <button
            onClick={toggleRecording}
            disabled={status === "Processing"}
            className="w-20 h-20 rounded-full bg-blue-600 hover:bg-blue-500 text-3xl transition disabled:opacity-50"
          >
            🎙️
          </button>
        </div>

        <p className="text-center text-slate-400 text-sm mt-4">
          Click the microphone to start or stop recording
        </p>
      </div>
    </main>
  );
}
