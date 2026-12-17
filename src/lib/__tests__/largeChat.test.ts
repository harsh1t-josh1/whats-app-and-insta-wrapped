import { describe, expect, it } from 'vitest';
import { ChatParseError, MAX_FILE_SIZE_BYTES, parseWhatsAppChat, readChatFile } from '../parser';
import { computeChatStats } from '../stats';

function generateFakeChat(targetBytes: number): string {
  const sampleLines = [
    '01/05/25, 9:00 AM - Meera: Morning! Coffee before class today? ☕✨\n',
    '01/05/25, 9:02 AM - Aarav: Yes!! Give me 10 mins 😂\n',
    '01/05/25, 9:05 AM - Meera: Cool, bringing the indie playlist 🎧\n',
    '01/05/25, 9:07 AM - Aarav: Elite choice, also maggi later?\n',
    '01/05/25, 11:30 PM - Meera: Still awake watching reels 😂\n',
    '01/05/25, 11:35 PM - Aarav: Good night Meera! 🌙\n',
  ];
  const block = sampleLines.join('');
  const blockBytes = new TextEncoder().encode(block).length;
  const repeats = Math.floor(targetBytes / blockBytes);
  return block.repeat(repeats);
}

describe('large chat exports (5 MB and 50 MB)', () => {
  it('parses and computes stats for a 5 MB chat export', async () => {
    const fiveMb = 5 * 1024 * 1024;
    const raw = generateFakeChat(fiveMb);
    const file = new File([raw], 'chat-5mb.txt', { type: 'text/plain' });

    const text = await readChatFile(file);
    let lastParseProg = 0;
    const parsed = parseWhatsAppChat(text, (p) => {
      lastParseProg = p;
    });
    let lastStatsProg = 0;
    const stats = computeChatStats(parsed, (p) => {
      lastStatsProg = p;
    });

    expect(lastParseProg).toBe(1);
    expect(lastStatsProg).toBe(1);
    expect(stats.participants).toEqual(['Meera', 'Aarav']);
    expect(stats.totalMessages).toBeGreaterThan(80000);
  }, 20000);

  it('parses and computes stats for a 50 MB chat export', async () => {
    const fiftyMb = 50 * 1024 * 1024;
    const raw = generateFakeChat(fiftyMb);
    const file = new File([raw], 'chat-50mb.txt', { type: 'text/plain' });

    const text = await readChatFile(file);
    const parsed = parseWhatsAppChat(text);
    const stats = computeChatStats(parsed);

    expect(stats.participants).toEqual(['Meera', 'Aarav']);
    expect(stats.totalMessages).toBeGreaterThan(800000);
  }, 60000);

  it('rejects files larger than 50 MB with FILE_TOO_LARGE', async () => {
    const oversized = {
      name: 'too-big.txt',
      size: MAX_FILE_SIZE_BYTES + 1,
    } as File;

    await expect(readChatFile(oversized)).rejects.toThrowError(ChatParseError);
    try {
      await readChatFile(oversized);
    } catch (e) {
      expect((e as ChatParseError).code).toBe('FILE_TOO_LARGE');
    }
  });
});
