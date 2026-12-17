import type {
  ChatMessage,
  ChatStats,
  Chronotype,
  EmojiCount,
  LongestWait,
  ParsedChat,
  WordCount,
} from '../types/chat';

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const GOODBYE_RE =
  /\b(good\s*night|gn|gnite|nighty|sweet\s*dreams|sleep\s*well|shubh\s*ratri|bye+|tata|see\s*(you|ya)|cya|ttyl|gtg|gotta\s*go|going\s*to\s*sleep|so\s*ja|soja|chal\s*bye|chalo\s*bye|kal\s*baat|take\s*care|tc)\b/i;

const URL_RE = /(?:https?:\/\/|www\.)\S+/gi;
const EMOJI_RE = /\p{Extended_Pictographic}/u;

const STOP_WORDS = new Set([
  // English filler & pronouns
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for',
  'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his',
  'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my',
  'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if',
  'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like',
  'time', 'no', 'just', 'him', 'know', 'take', 'into', 'your', 'good', 'some',
  'could', 'them', 'see', 'other', 'than', 'then', 'now', 'look', 'only',
  'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how',
  'our', 'work', 'first', 'well', 'way', 'even', 'new', 'want', 'because',
  'any', 'these', 'give', 'day', 'most', 'us', 'is', 'are', 'was', 'were',
  'am', 'been', 'being', 'has', 'had', 'did', 'does', 'doing', 'im', "i'm",
  "don't", 'dont', "it's", 'its', "that's", 'thats', "you're", 'youre',
  'yeah', 'yea', 'yes', 'yep', 'nah', 'nope', 'ok', 'okay', 'oky', 'okk',
  'okie', 'hmm', 'hmmm', 'hm', 'oh', 'ah', 'uh', 'um', 'lol', 'lmao', 'haha',
  'hahaha', 'hehe', 'bro', 'ya', 'yo', 'hey', 'hi', 'hello', 'very', 'much',
  'too', 'more', 'got', 'going', 'gonna', 'wanna', 'really', 'still', 'here',
  'where', 'why', 'what', 'should', 'need', 'let', 'lets', "let's", 'thing',
  'things', 'right', 'left', 'sure', 'wait', 'tell', 'said', 'told',

  // Hinglish filler & common particles
  'hai', 'hain', 'ha', 'haan', 'han', 'na', 'nahi', 'nhi', 'ni', 'ka', 'ki',
  'ke', 'ko', 'se', 'me', 'mein', 'mai', 'main', 'par', 'pe', 'per', 'aur',
  'ya', 'bhi', 'hi', 'toh', 'to', 'tu', 'tum', 'aap', 'hum', 'wo', 'woh',
  'ye', 'yeh', 'ab', 'abhi', 'kya', 'kyu', 'kyun', 'kaisa', 'kaise', 'kaisi',
  'kab', 'kahan', 'kaun', 'kis', 'kisi', 'koi', 'kuch', 'sab', 'kar', 'karo',
  'karna', 'karta', 'karti', 'karte', 'kiya', 'kr', 'kro', 'krna', 'ho', 'hoga',
  'hogi', 'honge', 'hua', 'hui', 'hue', 'tha', 'thi', 'the', 'raha', 'rahi',
  'rahe', 'rha', 'rhi', 'rhe', 'gaya', 'gayi', 'gaye', 'gya', 'gyi', 'de',
  'do', 'dena', 'diya', 'le', 'lo', 'lena', 'liya', 'aa', 'aao', 'aaya',
  'aayi', 'ja', 'jao', 'jana', 'chal', 'chalo', 'baat', 'bata', 'batao',
  'bol', 'bolo', 'bola', 'boli', 'dekh', 'dekho', 'sun', 'suno', 'lag', 'laga',
  'lagi', 'lekin', 'magar', 'agar', 'phir', 'fir', 'bas', 'bs', 'zyada',
  'thoda', 'bohot', 'bahut', 'bht', 'achha', 'acha', 'accha', 'theek', 'thik',
  'arre', 'arey', 'abe', 'yaar', 'yr', 'bhai', 'ek', 'do', 'teen', 'mere',
  'mera', 'meri', 'tera', 'tere', 'teri', 'tumhara', 'apna', 'apne', 'apni',
  'uska', 'uski', 'uske', 'iska', 'iski', 'iske', 'wala', 'wali', 'wale',
  'liya', 'liye', 'liye', 'sath', 'saath', 'pass', 'paas', 'hu', 'hun', 'hoon',
]);

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function isGoodbyeMessage(text: string): boolean {
  return GOODBYE_RE.test(text);
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

function classifyChronotype(hours: number[], peakHour: number): Chronotype {
  const nightCount = [22, 23, 0, 1, 2, 3, 4].reduce((sum, h) => sum + hours[h], 0);
  const morningCount = [5, 6, 7, 8, 9, 10, 11].reduce((sum, h) => sum + hours[h], 0);

  if ((peakHour >= 21 || peakHour <= 4) && nightCount >= morningCount) {
    return 'Night Owl';
  }
  if (peakHour >= 5 && peakHour <= 11 && morningCount >= nightCount) {
    return 'Early Bird';
  }
  if (nightCount > morningCount * 1.4) return 'Night Owl';
  if (morningCount > nightCount * 1.4) return 'Early Bird';
  return 'Afternoon Vibes';
}

function extractEmojis(text: string, segmenter: Intl.Segmenter): string[] {
  if (!EMOJI_RE.test(text)) return [];
  const emojis: string[] = [];
  for (const { segment } of segmenter.segment(text)) {
    if (EMOJI_RE.test(segment)) {
      emojis.push(segment);
    }
  }
  return emojis;
}

function extractWords(text: string): string[] {
  const withoutUrls = text.replace(URL_RE, ' ');
  const tokens = withoutUrls
    .toLowerCase()
    .split(/[^a-z0-9'\u0900-\u097f]+/i)
    .map((t) => t.replace(/^'+|'+$/g, ''))
    .filter((t) => t.length >= 2 && !/^\d+$/.test(t) && !STOP_WORDS.has(t));
  return tokens;
}

function computeLongestStreak(sortedDateKeys: string[]): {
  longestStreakDays: number;
  streakStart: string | null;
  streakEnd: string | null;
} {
  if (sortedDateKeys.length === 0) {
    return { longestStreakDays: 0, streakStart: null, streakEnd: null };
  }

  let bestLen = 1;
  let bestStart = sortedDateKeys[0];
  let bestEnd = sortedDateKeys[0];

  let curLen = 1;
  let curStart = sortedDateKeys[0];

  for (let i = 1; i < sortedDateKeys.length; i++) {
    const prevDate = new Date(`${sortedDateKeys[i - 1]}T00:00:00Z`).getTime();
    const currDate = new Date(`${sortedDateKeys[i]}T00:00:00Z`).getTime();
    const diffDays = Math.round((currDate - prevDate) / ONE_DAY_MS);

    if (diffDays === 1) {
      curLen += 1;
      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
        bestEnd = sortedDateKeys[i];
      }
    } else {
      curLen = 1;
      curStart = sortedDateKeys[i];
    }
  }

  return {
    longestStreakDays: bestLen,
    streakStart: bestStart,
    streakEnd: bestEnd,
  };
}

/**
 * Compute all Wrapped statistics for a parsed two-person chat.
 */
export function computeChatStats(
  parsed: ParsedChat,
  onProgress?: (fraction: number) => void
): ChatStats {
  const { participants, messages } = parsed;
  const [p1, p2] = participants;

  const messageCounts: Record<string, number> = { [p1]: 0, [p2]: 0 };
  const approachCounts: Record<string, number> = { [p1]: 0, [p2]: 0 };
  const replyGaps: Record<string, number[]> = { [p1]: [], [p2]: [] };
  const emojiMaps: Record<string, Map<string, number>> = {
    [p1]: new Map(),
    [p2]: new Map(),
  };
  const wordMaps: Record<string, Map<string, number>> = {
    [p1]: new Map(),
    [p2]: new Map(),
  };
  const hours: Record<string, number[]> = {
    [p1]: new Array<number>(24).fill(0),
    [p2]: new Array<number>(24).fill(0),
  };

  const dayCounts = new Map<string, number>();
  const monthCounts = new Map<string, number>();

  const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

  let totalConversations = 0;
  let longestWait: LongestWait | null = null;
  let prevMsg: ChatMessage | null = null;

  const totalMsgs = messages.length;
  for (let i = 0; i < totalMsgs; i++) {
    if (onProgress && i % 25000 === 0) {
      onProgress(i / totalMsgs);
    }
    const msg = messages[i];
    const sender = msg.sender;
    messageCounts[sender] = (messageCounts[sender] ?? 0) + 1;

    // Day & month counts
    const dayKey = formatDateKey(msg.timestamp);
    dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);

    const monthKey = formatMonthKey(msg.timestamp);
    monthCounts.set(monthKey, (monthCounts.get(monthKey) ?? 0) + 1);

    // Hourly activity
    const hour = msg.timestamp.getHours();
    hours[sender][hour] += 1;

    // Conversation starter (first message or 6+ hours of silence)
    if (!prevMsg || msg.timestamp.getTime() - prevMsg.timestamp.getTime() >= SIX_HOURS_MS) {
      totalConversations += 1;
      approachCounts[sender] = (approachCounts[sender] ?? 0) + 1;
    }

    // Reply time & ghosting (exclude gaps after obvious goodbye/good night)
    if (prevMsg && prevMsg.sender !== sender && !isGoodbyeMessage(prevMsg.text)) {
      const gapMinutes = (msg.timestamp.getTime() - prevMsg.timestamp.getTime()) / 60000;
      if (gapMinutes >= 0) {
        replyGaps[sender].push(gapMinutes);
        if (!longestWait || gapMinutes > longestWait.minutes) {
          longestWait = {
            waiter: prevMsg.sender,
            replier: sender,
            minutes: gapMinutes,
            date: dayKey,
          };
        }
      }
    }

    // Emojis & words (exclude media & deleted messages)
    if (!msg.isMedia && !msg.isDeleted) {
      for (const emoji of extractEmojis(msg.text, segmenter)) {
        const map = emojiMaps[sender];
        map.set(emoji, (map.get(emoji) ?? 0) + 1);
      }

      for (const word of extractWords(msg.text)) {
        const map = wordMaps[sender];
        map.set(word, (map.get(word) ?? 0) + 1);
      }
    }

    prevMsg = msg;
  }

  if (onProgress) onProgress(1);

  const start = messages[0].timestamp;
  const end = messages[messages.length - 1].timestamp;
  const startDayMs = new Date(`${formatDateKey(start)}T00:00:00Z`).getTime();
  const endDayMs = new Date(`${formatDateKey(end)}T00:00:00Z`).getTime();
  const totalDays = Math.max(1, Math.round((endDayMs - startDayMs) / ONE_DAY_MS) + 1);

  const topTexter = messageCounts[p1] >= messageCounts[p2] ? p1 : p2;

  // Most active day
  let mostActiveDay = { date: formatDateKey(start), count: 0 };
  for (const [date, count] of dayCounts.entries()) {
    if (count > mostActiveDay.count) {
      mostActiveDay = { date, count };
    }
  }

  // Busiest month
  let busiestMonth = { month: formatMonthKey(start), count: 0 };
  for (const [month, count] of monthCounts.entries()) {
    if (count > busiestMonth.count) {
      busiestMonth = { month, count };
    }
  }

  // Approaches first leader
  const approachLeader = approachCounts[p1] >= approachCounts[p2] ? p1 : p2;

  // Median reply times
  const medianReplyMinutes: Record<string, number> = {
    [p1]: Math.round(computeMedian(replyGaps[p1]) * 10) / 10,
    [p2]: Math.round(computeMedian(replyGaps[p2]) * 10) / 10,
  };

  let biggerGhoster: string | null = null;
  if (medianReplyMinutes[p1] > medianReplyMinutes[p2]) {
    biggerGhoster = p1;
  } else if (medianReplyMinutes[p2] > medianReplyMinutes[p1]) {
    biggerGhoster = p2;
  }

  // Top 3 emojis per person
  const topEmojis: Record<string, EmojiCount[]> = {};
  for (const p of participants) {
    topEmojis[p] = Array.from(emojiMaps[p].entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([emoji, count]) => ({ emoji, count }));
  }

  // Top 5 words per person
  const topWords: Record<string, WordCount[]> = {};
  for (const p of participants) {
    topWords[p] = Array.from(wordMaps[p].entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word, count]) => ({ word, count }));
  }

  // Peak hour & chronotype per person
  const peakHour: Record<string, number> = {};
  const chronotype: Record<string, Chronotype> = {};
  for (const p of participants) {
    const hArr = hours[p];
    let bestH = 0;
    for (let h = 1; h < 24; h++) {
      if (hArr[h] > hArr[bestH]) bestH = h;
    }
    peakHour[p] = bestH;
    chronotype[p] = classifyChronotype(hArr, bestH);
  }

  // Streaks
  const sortedDates = Array.from(dayCounts.keys()).sort();
  const streaks = computeLongestStreak(sortedDates);

  return {
    participants,
    dateRange: { start, end, totalDays },
    totalMessages: messages.length,
    messageCounts,
    topTexter,
    mostActiveDay,
    approachesFirst: {
      counts: approachCounts,
      totalConversations,
      leader: approachLeader,
    },
    ghosting: {
      medianReplyMinutes,
      longestWait,
      biggerGhoster,
    },
    topEmojis,
    topWords,
    hourlyActivity: {
      hours,
      peakHour,
      chronotype,
    },
    streaks: {
      ...streaks,
      busiestMonth,
    },
  };
}
