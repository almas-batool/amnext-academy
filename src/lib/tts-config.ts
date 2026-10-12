export const TTS_LANGUAGES = {
  "en-US": { label: "English", languageCode: "en-US", translationCode: "en", voiceNames: ["en-US-Neural2-F", "en-US-Wavenet-F", "en-US-Standard-F"], fallbackLocales: ["en-GB"] },
  "es-US": { label: "Spanish", languageCode: "es-US", translationCode: "es", voiceNames: ["es-US-Neural2-A", "es-US-Wavenet-A", "es-US-Standard-A"], fallbackLocales: ["es-ES"] },
  "fr-FR": { label: "French", languageCode: "fr-FR", translationCode: "fr", voiceNames: ["fr-FR-Neural2-A", "fr-FR-Wavenet-A", "fr-FR-Standard-A"], fallbackLocales: ["fr-CA"] },
  "hi-IN": { label: "Hindi", languageCode: "hi-IN", translationCode: "hi", voiceNames: ["hi-IN-Neural2-A", "hi-IN-Wavenet-A", "hi-IN-Standard-A"], fallbackLocales: ["en-IN", "en-US"] },
  "ur-PK": { label: "Urdu", languageCode: "ur-PK", translationCode: "ur", voiceNames: ["ur-PK-Wavenet-A", "ur-PK-Standard-A"], fallbackLocales: ["ur-IN", "hi-IN", "en-IN"] },
  "cmn-CN": { label: "Chinese (Mandarin)", languageCode: "cmn-CN", translationCode: "zh-CN", voiceNames: ["cmn-CN-Wavenet-A", "cmn-CN-Standard-A"], fallbackLocales: ["yue-HK"] },
  "fil-PH": { label: "Tagalog/Filipino", languageCode: "fil-PH", translationCode: "tl", voiceNames: ["fil-PH-Wavenet-A", "fil-PH-Standard-A"], fallbackLocales: ["en-PH", "en-US"] },
  "vi-VN": { label: "Vietnamese", languageCode: "vi-VN", translationCode: "vi", voiceNames: ["vi-VN-Neural2-A", "vi-VN-Wavenet-A", "vi-VN-Standard-A"], fallbackLocales: ["en-US"] },
  "ko-KR": { label: "Korean", languageCode: "ko-KR", translationCode: "ko", voiceNames: ["ko-KR-Neural2-A", "ko-KR-Wavenet-A", "ko-KR-Standard-A"], fallbackLocales: ["en-US"] },
  "ru-RU": { label: "Russian", languageCode: "ru-RU", translationCode: "ru", voiceNames: ["ru-RU-Wavenet-A", "ru-RU-Standard-A"], fallbackLocales: ["en-US"] },
} as const;

export type TTSLanguage = keyof typeof TTS_LANGUAGES;
