export interface ChatMessage {
  timestamp: Date;
  sender: string;
  text: string;
  isMedia: boolean;
  isDeleted: boolean;
}

export interface ParsedChat {
  participants: [string, string];
  messages: ChatMessage[];
  format: 'android' | 'iphone' | 'instagram-json' | 'instagram-html';
  dateOrder: 'DMY' | 'MDY';
}

export interface EmojiCount {
  emoji: string;
  count: number;
}

export interface WordCount {
  word: string;
  count: number;
}

export interface LongestWait {
  waiter: string;
  replier: string;
  minutes: number;
  date: string;
}

export type Chronotype = 'Night Owl' | 'Early Bird' | 'Afternoon Vibes';

export interface ChatStats {
  participants: [string, string];
  dateRange: {
    start: Date;
    end: Date;
    totalDays: number;
  };
  totalMessages: number;
  messageCounts: Record<string, number>;
  topTexter: string;
  mostActiveDay: {
    date: string;
    count: number;
  };
  approachesFirst: {
    counts: Record<string, number>;
    totalConversations: number;
    leader: string;
  };
  ghosting: {
    medianReplyMinutes: Record<string, number>;
    longestWait: LongestWait | null;
    biggerGhoster: string | null;
  };
  topEmojis: Record<string, EmojiCount[]>;
  topWords: Record<string, WordCount[]>;
  hourlyActivity: {
    hours: Record<string, number[]>;
    peakHour: Record<string, number>;
    chronotype: Record<string, Chronotype>;
  };
  streaks: {
    longestStreakDays: number;
    streakStart: string | null;
    streakEnd: string | null;
    busiestMonth: {
      month: string;
      count: number;
    };
  };
}
