import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { ChatParseError, parseWhatsAppChat, readChatFile } from '../parser';

describe('parseWhatsAppChat', () => {
  it('parses Android 12h format with hidden Unicode and narrow spaces', () => {
    const raw = `\ufeff\u200e31/12/25, 9:41\u202fPM - Messages and calls are end-to-end encrypted.
31/12/25, 9:42\u202fPM - Alice: Hey there!
31/12/25, 9:43\u202fPM - Bob: Happy New Year!`;

    const parsed = parseWhatsAppChat(raw);
    expect(parsed.format).toBe('android');
    expect(parsed.dateOrder).toBe('DMY');
    expect(parsed.participants).toEqual(['Alice', 'Bob']);
    expect(parsed.messages).toHaveLength(2);
    expect(parsed.messages[0].timestamp.getHours()).toBe(21);
    expect(parsed.messages[0].timestamp.getMinutes()).toBe(42);
  });

  it('parses iPhone format with seconds and 24h time', () => {
    const raw = `[31/12/25, 21:41:05] Alice: First line
Second line
[31/12/25, 21:42:10] Bob: Got it!`;

    const parsed = parseWhatsAppChat(raw);
    expect(parsed.format).toBe('iphone');
    expect(parsed.messages).toHaveLength(2);
    expect(parsed.messages[0].text).toBe('First line\nSecond line');
    expect(parsed.messages[1].timestamp.getSeconds()).toBe(10);
  });

  it('auto-detects MM/DD when second part exceeds 12 and defaults to DD/MM when ambiguous', () => {
    const mdyRaw = `12/25/25, 10:00 AM - Alice: Merry Christmas
12/26/25, 10:05 AM - Bob: You too!`;
    const mdyParsed = parseWhatsAppChat(mdyRaw);
    expect(mdyParsed.dateOrder).toBe('MDY');
    expect(mdyParsed.messages[0].timestamp.getMonth()).toBe(11);
    expect(mdyParsed.messages[0].timestamp.getDate()).toBe(25);

    const ambigRaw = `05/06/25, 10:00 AM - Alice: Hi
06/06/25, 10:05 AM - Bob: Hello`;
    const ambigParsed = parseWhatsAppChat(ambigRaw);
    expect(ambigParsed.dateOrder).toBe('DMY');
    expect(ambigParsed.messages[0].timestamp.getMonth()).toBe(5);
    expect(ambigParsed.messages[0].timestamp.getDate()).toBe(5);
  });

  it('flags media and deleted messages without dropping them from timeline', () => {
    const raw = `01/05/25, 10:00 AM - Alice: <Media omitted>
01/05/25, 10:01 AM - Bob: image omitted
01/05/25, 10:02 AM - Alice: This message was deleted
01/05/25, 10:03 AM - Bob: Normal message`;

    const parsed = parseWhatsAppChat(raw);
    expect(parsed.messages).toHaveLength(4);
    expect(parsed.messages[0].isMedia).toBe(true);
    expect(parsed.messages[1].isMedia).toBe(true);
    expect(parsed.messages[2].isDeleted).toBe(true);
    expect(parsed.messages[3].isMedia).toBe(false);
    expect(parsed.messages[3].isDeleted).toBe(false);
  });

  it('throws GROUP_CHAT error for more than 2 participants', () => {
    const raw = `01/05/25, 10:00 AM - Alice: Hi
01/05/25, 10:01 AM - Bob: Hello
01/05/25, 10:02 AM - Charlie: Hey everyone`;

    expect(() => parseWhatsAppChat(raw)).toThrowError(ChatParseError);
    try {
      parseWhatsAppChat(raw);
    } catch (e) {
      expect((e as ChatParseError).code).toBe('GROUP_CHAT');
    }
  });

  it('throws EMPTY_OR_UNPARSEABLE error for invalid text', () => {
    expect(() => parseWhatsAppChat('just some random notes\nnothing here')).toThrowError(
      ChatParseError
    );
  });

  it('reads .txt inside a .zip archive via readChatFile', async () => {
    const zip = new JSZip();
    zip.file('_chat.txt', '01/05/25, 10:00 AM - Alice: Hi\n01/05/25, 10:01 AM - Bob: Hey');
    const buffer = await zip.generateAsync({ type: 'arraybuffer' });
    const file = new File([buffer], 'WhatsApp Chat.zip', { type: 'application/zip' });

    const text = await readChatFile(file);
    expect(text).toContain('Alice: Hi');
    expect(text).toContain('Bob: Hey');
  });
});
