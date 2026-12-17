import { describe, expect, it } from 'vitest';
import { parseWhatsAppChat } from '../parser';
import { computeChatStats } from '../stats';
import { DEMO_CHAT_TEXT } from '../../sample/demoChat';

describe('computeChatStats', () => {
  it('computes volume, most active day, and conversation starters (6+ hours silence)', () => {
    const raw = `01/05/25, 9:00 AM - Alice: Morning
01/05/25, 9:05 AM - Bob: Morning!
01/05/25, 9:10 AM - Alice: Coffee?
01/05/25, 5:00 PM - Bob: Hey, free now!
01/05/25, 5:02 PM - Alice: Yes!
02/05/25, 10:00 AM - Alice: Next day`;

    const stats = computeChatStats(parseWhatsAppChat(raw));
    expect(stats.totalMessages).toBe(6);
    expect(stats.messageCounts).toEqual({ Alice: 4, Bob: 2 });
    expect(stats.topTexter).toBe('Alice');
    expect(stats.mostActiveDay).toEqual({ date: '2025-05-01', count: 5 });

    // Convo 1: 9:00 AM Alice
    // Convo 2: 5:00 PM Bob (7h 50m gap >= 6h)
    // Convo 3: Next day 10:00 AM Alice (16h 58m gap >= 6h)
    expect(stats.approachesFirst.totalConversations).toBe(3);
    expect(stats.approachesFirst.counts).toEqual({ Alice: 2, Bob: 1 });
    expect(stats.approachesFirst.leader).toBe('Alice');
  });

  it('computes median reply time and excludes gaps after goodbyes/good nights', () => {
    const raw = `01/05/25, 9:00 PM - Alice: Hey
01/05/25, 9:10 PM - Bob: Hi!
01/05/25, 9:12 PM - Alice: Good night!
02/05/25, 9:12 AM - Bob: Morning!
02/05/25, 9:14 AM - Alice: Morning`;

    const stats = computeChatStats(parseWhatsAppChat(raw));
    // Bob replied to Alice in 10m (9:00 PM -> 9:10 PM).
    // The 12h gap after "Good night!" MUST be excluded!
    // Alice replied to Bob in 2m (9:12 AM -> 9:14 AM).
    expect(stats.ghosting.medianReplyMinutes.Bob).toBe(10);
    expect(stats.ghosting.medianReplyMinutes.Alice).toBe(2);
    expect(stats.ghosting.longestWait?.minutes).toBe(10);
    expect(stats.ghosting.biggerGhoster).toBe('Bob');
  });

  it('counts combined emojis with Intl.Segmenter and ignores media/deleted messages', () => {
    const raw = `01/05/25, 10:00 AM - Alice: ❤️‍🔥 ❤️‍🔥 🫶🏽
01/05/25, 10:01 AM - Alice: <Media omitted>
01/05/25, 10:02 AM - Bob: 😂😂✨`;

    const stats = computeChatStats(parseWhatsAppChat(raw));
    expect(stats.topEmojis.Alice).toEqual([
      { emoji: '❤️‍🔥', count: 2 },
      { emoji: '🫶🏽', count: 1 },
    ]);
    expect(stats.topEmojis.Bob).toEqual([
      { emoji: '😂', count: 2 },
      { emoji: '✨', count: 1 },
    ]);
  });

  it('ranks favourite words while filtering English/Hinglish filler words, links, media, and deleted', () => {
    const raw = `01/05/25, 10:00 AM - Alice: hai ka ki ko the is and coffee coffee https://example.com/coffee
01/05/25, 10:01 AM - Alice: This message was deleted
01/05/25, 10:02 AM - Bob: chai maggi chai movie`;

    const stats = computeChatStats(parseWhatsAppChat(raw));
    expect(stats.topWords.Alice).toEqual([{ word: 'coffee', count: 2 }]);
    expect(stats.topWords.Bob).toEqual([
      { word: 'chai', count: 2 },
      { word: 'maggi', count: 1 },
      { word: 'movie', count: 1 },
    ]);
  });

  it('computes hourly activity, chronotypes, longest streak, and busiest month', () => {
    const raw = `01/05/25, 11:30 PM - Alice: Late night
02/05/25, 12:15 AM - Alice: Still up
02/05/25, 8:00 AM - Bob: Early bird
03/05/25, 8:15 AM - Bob: Morning
03/05/25, 8:20 AM - Alice: Hey
04/05/25, 8:30 AM - Bob: Streak day 4
10/06/25, 9:00 AM - Bob: June`;

    const stats = computeChatStats(parseWhatsAppChat(raw));
    expect(stats.streaks.longestStreakDays).toBe(4);
    expect(stats.streaks.streakStart).toBe('2025-05-01');
    expect(stats.streaks.streakEnd).toBe('2025-05-04');
    expect(stats.streaks.busiestMonth).toEqual({ month: '2025-05', count: 6 });
    expect(stats.hourlyActivity.chronotype.Alice).toBe('Night Owl');
    expect(stats.hourlyActivity.chronotype.Bob).toBe('Early Bird');
  });

  it('parses and computes stats for the built-in demo chat without errors', () => {
    const parsed = parseWhatsAppChat(DEMO_CHAT_TEXT);
    const stats = computeChatStats(parsed);
    expect(stats.participants).toEqual(['Meera', 'Aarav']);
    expect(stats.totalMessages).toBeGreaterThan(50);
    expect(stats.streaks.longestStreakDays).toBeGreaterThanOrEqual(5);
  });
});
