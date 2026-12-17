import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { decodeMetaMojibake, parseInstagramHtml, parseInstagramJson } from '../instagramParser';
import { ChatParseError, readChatFileWithKind } from '../parser';
import { computeChatStats } from '../stats';

describe('Instagram parser', () => {
  it('decodes Meta Latin-1 mojibake UTF-8 strings (emojis & accents)', () => {
    const mojibakeLaugh = '\u00f0\u009f\u0098\u0082';
    expect(decodeMetaMojibake(mojibakeLaugh)).toBe('😂');
    expect(decodeMetaMojibake('Hello world')).toBe('Hello world');
  });

  it('parses Instagram JSON export, sorts chronologically, and computes stats', () => {
    const rawJson = JSON.stringify({
      participants: [{ name: 'Meera' }, { name: 'Aarav' }],
      messages: [
        {
          sender_name: 'Aarav',
          timestamp_ms: 1756715000000,
          content: 'Always ready for coffee \u00f0\u009f\u0098\u0082',
        },
        {
          sender_name: 'Meera',
          timestamp_ms: 1756714800000,
          content: 'Good morning!',
        },
        {
          sender_name: 'Meera',
          timestamp_ms: 1756715100000,
          photos: [{ uri: 'photo.jpg' }],
        },
      ],
    });

    const parsed = parseInstagramJson(rawJson);
    expect(parsed.format).toBe('instagram-json');
    expect(parsed.participants).toEqual(['Meera', 'Aarav']);
    expect(parsed.messages).toHaveLength(3);
    expect(parsed.messages[0].text).toBe('Good morning!');
    expect(parsed.messages[1].text).toBe('Always ready for coffee 😂');
    expect(parsed.messages[2].isMedia).toBe(true);

    const stats = computeChatStats(parsed);
    expect(stats.totalMessages).toBe(3);
    expect(stats.topEmojis.Aarav[0]).toEqual({ emoji: '😂', count: 1 });
  });

  it('parses Instagram HTML export (message_1.html)', () => {
    const rawHtml = `
      <html><body>
        <div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder">
          <div class="_3-96 _2pio _2lek _2lel _a6-h">Meera</div>
          <div class="_3-96 _2let _a6-p"><div><div>Morning! &#9749;</div></div></div>
          <div class="_3-94 _2lem _a6-o">Sep 01, 2025 8:15 am</div>
        </div>
        <div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder">
          <div class="_3-96 _2pio _2lek _2lel _a6-h">Aarav</div>
          <div class="_3-96 _2let _a6-p"><div><div>On my way!</div></div></div>
          <div class="_3-94 _2lem _a6-o">Sep 01, 2025 8:17 am</div>
        </div>
      </body></html>
    `;

    const parsed = parseInstagramHtml(rawHtml);
    expect(parsed.format).toBe('instagram-html');
    expect(parsed.participants).toEqual(['Meera', 'Aarav']);
    expect(parsed.messages).toHaveLength(2);
    expect(parsed.messages[0].text).toBe('Morning! ☕');
  });

  it('throws GROUP_CHAT for Instagram group chats', () => {
    const groupJson = JSON.stringify({
      participants: [{ name: 'Meera' }, { name: 'Aarav' }, { name: 'Riya' }],
      messages: [
        { sender_name: 'Meera', timestamp_ms: 1756714800000, content: 'Hi' },
      ],
    });
    expect(() => parseInstagramJson(groupJson)).toThrowError(ChatParseError);
  });

  it('detects Instagram message_1.json inside a .zip archive', async () => {
    const zip = new JSZip();
    zip.file(
      'messages/inbox/meera/message_1.json',
      JSON.stringify({
        participants: [{ name: 'Meera' }, { name: 'Aarav' }],
        messages: [{ sender_name: 'Meera', timestamp_ms: 1756714800000, content: 'Hi' }],
      })
    );
    const buffer = await zip.generateAsync({ type: 'arraybuffer' });
    const file = new File([buffer], 'instagram-export.zip', { type: 'application/zip' });

    const { kind, text } = await readChatFileWithKind(file);
    expect(kind).toBe('instagram-json');
    expect(text).toContain('Meera');
  });
});
