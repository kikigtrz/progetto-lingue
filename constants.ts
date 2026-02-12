
import { Language } from './types';

export const LANGUAGES: Language[] = [
  { id: 1, name: 'Spagnolo', flag: '🇪🇸' },
  { id: 2, name: 'Francese', flag: '🇫🇷' },
  { id: 3, name: 'Tedesco', flag: '🇩🇪' },
  { id: 4, name: 'Giapponese', flag: '🇯🇵' },
  { id: 5, name: 'Italiano', flag: '🇮🇹' },
  { id: 6, name: 'Portoghese', flag: '🇵🇹' },
  { id: 7, name: 'Inglese', flag: '🇬🇧' },
  { id: 8, name: 'Coreano', flag: '🇰🇷' },
  { id: 9, name: 'Cinese (Mandarino)', flag: '🇨🇳' },
];

export const MODELS = {
  TEXT: 'gemini-3-flash-preview',
  PRO: 'gemini-3-pro-preview',
  LIVE: 'gemini-2.5-flash-native-audio-preview-12-2025'
};
