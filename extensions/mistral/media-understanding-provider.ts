import type { MediaUnderstandingProviderPlugin } from "openclaw/plugin-sdk/plugin-entry";
import {
  assertOkOrThrowHttpError,
  buildAudioTranscriptionFormData,
  postTranscriptionRequest,
  readProviderJsonObjectResponse,
  requireTranscriptionText,
  resolveProviderHttpRequestConfig,
} from "openclaw/plugin-sdk/provider-http";

const DEFAULT_MISTRAL_AUDIO_BASE_URL = "https://api.mistral.ai/v1";
const DEFAULT_MISTRAL_AUDIO_MODEL = "voxtral-mini-latest";

export const mistralMediaUnderstandingProvider = {
  id: "mistral",
  capabilities: ["audio"],
  defaultModels: { audio: DEFAULT_MISTRAL_AUDIO_MODEL },
  autoPriority: { audio: 50 },
  async transcribeAudio(req) {
    const apiKey = req.auth?.kind === "api-key" ? req.auth.apiKey : req.apiKey;
    const { baseUrl, allowPrivateNetwork, headers, dispatcherPolicy } =
      resolveProviderHttpRequestConfig({
        baseUrl: req.baseUrl,
        defaultBaseUrl: DEFAULT_MISTRAL_AUDIO_BASE_URL,
        headers: req.headers,
        request: req.request,
        defaultHeaders:
          req.auth?.kind !== "none" && apiKey ? { authorization: `Bearer ${apiKey}` } : undefined,
        api: "openai-audio-transcriptions",
        capability: "audio",
        transport: "media-understanding",
      });
    const model = req.model?.trim() || DEFAULT_MISTRAL_AUDIO_MODEL;
    const { response, release } = await postTranscriptionRequest({
      url: `${baseUrl}/audio/transcriptions`,
      headers,
      body: buildAudioTranscriptionFormData({
        buffer: req.buffer,
        fileName: req.fileName,
        mime: req.mime,
        fields: { model, language: req.language, prompt: req.prompt },
      }),
      timeoutMs: req.timeoutMs,
      ...(req.signal ? { signal: req.signal } : {}),
      fetchFn: req.fetchFn ?? fetch,
      pinDns: false,
      allowPrivateNetwork,
      dispatcherPolicy,
    });
    try {
      await assertOkOrThrowHttpError(response, "Audio transcription failed", {
        requestHeaders: headers,
      });
      const payload = await readProviderJsonObjectResponse(response, "Audio transcription failed", {
        requestHeaders: headers,
      });
      return {
        text: requireTranscriptionText(payload.text, "Audio transcription response missing text"),
        model,
      };
    } finally {
      await release();
    }
  },
} satisfies MediaUnderstandingProviderPlugin;
