import { LoveLanguage } from '../data/languages';

const SPEECH_LOCALE_OVERRIDES: Record<string, string> = {
  'zh-cn': 'zh-CN',
  'zh-tw': 'zh-TW',
  yue: 'zh-HK',
  tl: 'fil-PH',
  no: 'nb-NO',
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  pt: 'pt-BR',
  ru: 'ru-RU',
  nl: 'nl-NL',
  pl: 'pl-PL',
  uk: 'uk-UA',
  el: 'el-GR',
  sv: 'sv-SE',
  da: 'da-DK',
  fi: 'fi-FI',
  cs: 'cs-CZ',
  sk: 'sk-SK',
  hu: 'hu-HU',
  ro: 'ro-RO',
  bg: 'bg-BG',
  hr: 'hr-HR',
  hi: 'hi-IN',
  ja: 'ja-JP',
  ko: 'ko-KR',
  bn: 'bn-IN',
  pa: 'pa-IN',
  ur: 'ur-PK',
  ta: 'ta-IN',
  te: 'te-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  th: 'th-TH',
  vi: 'vi-VN',
  id: 'id-ID',
  ms: 'ms-MY',
  ar: 'ar-SA',
  he: 'he-IL',
  fa: 'fa-IR',
  tr: 'tr-TR',
};

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancel edge errors
  }
}

export function speakLovePhrase(
  language: LoveLanguage,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): boolean {
  if (!isSpeechSupported()) {
    callbacks?.onError?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }

  const targetLocale = SPEECH_LOCALE_OVERRIDES[language.id] || language.iso || 'en-US';
  const baseTag = targetLocale.split('-')[0].toLowerCase();
  const utterance = new SpeechSynthesisUtterance(language.phrase);
  utterance.lang = targetLocale;
  utterance.rate = 0.9;
  utterance.pitch = 1.0;

  try {
    const voices = window.speechSynthesis.getVoices();
    const exactMatch = voices.find(
      (v) => v.lang.toLowerCase() === targetLocale.toLowerCase()
    );
    const prefixMatch = voices.find(
      (v) => v.lang.toLowerCase().split('-')[0] === baseTag
    );
    const chosenVoice = exactMatch || prefixMatch;
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    }
  } catch {
    // Continue with default voice + targetLocale
  }

  utterance.onstart = () => callbacks?.onStart?.();
  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onError?.();

  try {
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    callbacks?.onError?.();
    return false;
  }
}
