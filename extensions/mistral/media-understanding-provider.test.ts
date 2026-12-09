import {
  createRequestCaptureJsonFetch,
  installPinnedHostnameTestHooks,
} from "openclaw/plugin-sdk/test-media-understanding";
import { describe, expect, it, vi } from "vitest";
import { mistralMediaUnderstandingProvider } from "./media-understanding-provider.js";

vi.mock("openclaw/plugin-sdk/media-understanding", () => {
  throw new Error("Mistral transcription must work without the deprecated media-understanding SDK");
});

installPinnedHostnameTestHooks();

describe("mistralMediaUnderstandingProvider", () => {
  it("uses Mistral base URL by default", async () => {
    const { fetchFn, getRequest } = createRequestCaptureJsonFetch({ text: "bonjour" });

    const result = await mistralMediaUnderstandingProvider.transcribeAudio({
      buffer: Buffer.from("audio-bytes"),
      fileName: "voice.ogg",
      apiKey: "test-mistral-key",
      timeoutMs: 5000,
      fetchFn,
    });

    expect(getRequest().url).toBe("https://api.mistral.ai/v1/audio/transcriptions");
    expect(new Headers(getRequest().init?.headers).get("authorization")).toBe(
      "Bearer test-mistral-key",
    );
    expect(result).toEqual({ text: "bonjour", model: "voxtral-mini-latest" });
  });

  it("allows overriding baseUrl", async () => {
    const { fetchFn, getRequest } = createRequestCaptureJsonFetch({ text: "ok" });

    await mistralMediaUnderstandingProvider.transcribeAudio({
      buffer: Buffer.from("audio"),
      fileName: "note.mp3",
      apiKey: "key",
      timeoutMs: 1000,
      baseUrl: "https://custom.mistral.example/v1",
      auth: { kind: "none", source: "test" },
      fetchFn,
    });

    expect(getRequest().url).toBe("https://custom.mistral.example/v1/audio/transcriptions");
    expect(new Headers(getRequest().init?.headers).get("authorization")).toBeNull();
  });
});
