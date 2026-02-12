
export enum AppMode {
  SELECTION = 'SELECTION',
  CONVERSATION = 'CONVERSATION',
  LESSON = 'LESSON',
  LIVE = 'LIVE'
}

export interface UserStats {
  vocabulary: number;
  grammar: number;
  fluency: number;
  sessions: number;
  wordsLearned: number;
}

export interface Goal {
  id: string;
  text: string;
  progress: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  feedback?: {
    grammar?: string;
    vocabulary?: string;
    pronunciation?: string;
    positiveSuggestion?: string;
  };
  isAudio?: boolean;
}

export interface Language {
  id: number;
  name: string;
  flag: string;
}
