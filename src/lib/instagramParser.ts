import type { ChatMessage, ParsedChat } from '../types/chat';
import { ChatParseError } from './parser';

/**
 * Meta/Instagram JSON exports encode UTF-8 bytes as Latin-1 code points
 * (e.g. "\u00f0\u009f\u0098\u0082" instead of "😂"). Decode them back to UTF-8.
 */
export function decodeMetaMojibake(str: string): string {
  if (!/[\u0080-\u00ff]/.test(str)) return str;
  try {
    const bytes = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      if (code > 255) return str;
      bytes[i] = code;
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return str;
  }
}

interface InstagramJsonMessage {
  sender_name?: string;
  timestamp_ms?: number;
  content?: string;
  is_unsent?: boolean;
  photos?: unknown[];
  videos?: unknown[];
  audio_files?: unknown[];
  gifs?: unknown[];
  share?: unknown;
}

interface InstagramJsonExport {
  participants?: Array<{ name?: string }>;
  messages?: InstagramJsonMessage[];
}

/**
 * Parse an Instagram DM JSON export (`message_1.json`).
 */
export function parseInstagramJson(
  rawJson: string,
  onProgress?: (fraction: number) => void
): ParsedChat {
  let data: InstagramJsonExport;
  try {
    data = JSON.parse(rawJson) as InstagramJsonExport;
  } catch {
    throw new ChatParseError(
      'EMPTY_OR_UNPARSEABLE',
      "We couldn't parse this Instagram JSON file. Make sure it's a valid message_1.json export."
    );
  }

  if (!Array.isArray(data.messages) || data.messages.length === 0) {
    throw new ChatParseError(
      'EMPTY_OR_UNPARSEABLE',
      'No messages were found in this Instagram JSON export.'
    );
  }

  const rawParticipants = (data.participants ?? [])
    .map((p) => (p.name ? decodeMetaMojibake(p.name).trim() : ''))
    .filter(Boolean);

  const messages: ChatMessage[] = [];
  const total = data.messages.length;

  for (let i = 0; i < total; i++) {
    if (onProgress && i % 25000 === 0) {
      onProgress(i / total);
    }

    const m = data.messages[i];
    if (!m.sender_name || typeof m.timestamp_ms !== 'number') continue;

    const sender = decodeMetaMojibake(m.sender_name).trim();
    const rawContent = m.content ? decodeMetaMojibake(m.content) : '';
    const isDeleted = Boolean(m.is_unsent) || /unsent a message/i.test(rawContent);
    const hasMediaAttachment = Boolean(
      (m.photos && m.photos.length > 0) ||
        (m.videos && m.videos.length > 0) ||
        (m.audio_files && m.audio_files.length > 0) ||
        (m.gifs && m.gifs.length > 0) ||
        m.share
    );
    const isMedia = !rawContent && hasMediaAttachment;

    messages.push({
      timestamp: new Date(m.timestamp_ms),
      sender,
      text: rawContent || (isMedia ? '<Media>' : ''),
      isMedia,
      isDeleted,
    });
  }

  if (onProgress) onProgress(1);

  if (messages.length === 0) {
    throw new ChatParseError(
      'EMPTY_OR_UNPARSEABLE',
      'No valid messages were found in this Instagram JSON export.'
    );
  }

  const uniqueSenders = Array.from(
    new Set(rawParticipants.length > 0 ? rawParticipants : messages.map((m) => m.sender))
  );

  if (uniqueSenders.length > 2) {
    throw new ChatParseError(
      'GROUP_CHAT',
      `Looks like an Instagram group chat with ${uniqueSenders.length} people! Group Wrapped is coming soon — Version 1 is built for two-person chats.`
    );
  }

  if (uniqueSenders.length < 2) {
    throw new ChatParseError(
      'SINGLE_PARTICIPANT',
      'We only found messages from one person in this Instagram export. Try uploading a two-person chat!'
    );
  }

  messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  return {
    participants: [uniqueSenders[0], uniqueSenders[1]],
    messages,
    format: 'instagram-json',
    dateOrder: 'DMY',
  };
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .trim()
  );
}

/**
 * Parse an Instagram DM HTML export (`message_1.html`) without DOMParser
 * so it works inside Web Workers and Node tests.
 */
export function parseInstagramHtml(
  rawHtml: string,
  onProgress?: (fraction: number) => void
): ParsedChat {
  // Meta HTML exports wrap each message in a div with class "_a6-g" (or similar)
  // containing sender, content, and timestamp ("Sep 01, 2025 8:15 am").
  const parts = rawHtml.split(/<div[^>]*class="[^"]*_a6-g[^"]*"[^>]*>/i);

  const senderRe = /<(?:div|h2)[^>]*class="[^"]*_a6-h[^"]*"[^>]*>([\s\S]*?)<\/(?:div|h2)>/i;
  const contentRe = /<div[^>]*class="[^"]*_a6-p[^"]*"[^>]*>([\s\S]*?)<div[^>]*class="[^"]*_a6-o[^"]*"/i;
  const timeRe = /<div[^>]*class="[^"]*_a6-o[^"]*"[^>]*>([\s\S]*?)<\/div>/i;

  const messages: ChatMessage[] = [];
  const totalParts = parts.length;

  for (let i = 1; i < totalParts; i++) {
    if (onProgress && i % 5000 === 0) {
      onProgress(i / totalParts);
    }

    const block = parts[i];
    const senderMatch = block.match(senderRe);
    const timeMatch = block.match(timeRe);
    if (!senderMatch || !timeMatch) continue;

    const sender = stripTags(senderMatch[1]);
    const timeStr = stripTags(timeMatch[1]);
    const timestamp = new Date(timeStr);
    if (!sender || Number.isNaN(timestamp.getTime())) continue;

    const contentMatch = block.match(contentRe);
    const text = contentMatch ? stripTags(contentMatch[1]) : '';
    const isDeleted = /unsent a message/i.test(text);
    const isMedia = !text || /^sent an attachment\.?$/i.test(text);

    messages.push({
      timestamp,
      sender,
      text: text || '<Media>',
      isMedia,
      isDeleted,
    });
  }

  if (onProgress) onProgress(1);

  if (messages.length === 0) {
    throw new ChatParseError(
      'EMPTY_OR_UNPARSEABLE',
      "We couldn't find any Instagram messages in this HTML file. Make sure it's a standard Instagram message_1.html export."
    );
  }

  const uniqueSenders = Array.from(new Set(messages.map((m) => m.sender)));
  if (uniqueSenders.length > 2) {
    throw new ChatParseError(
      'GROUP_CHAT',
      `Looks like an Instagram group chat with ${uniqueSenders.length} people! Group Wrapped is coming soon — Version 1 is built for two-person chats.`
    );
  }
  if (uniqueSenders.length < 2) {
    throw new ChatParseError(
      'SINGLE_PARTICIPANT',
      'We only found messages from one person in this Instagram export. Try uploading a two-person chat!'
    );
  }

  messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  return {
    participants: [uniqueSenders[0], uniqueSenders[1]],
    messages,
    format: 'instagram-html',
    dateOrder: 'DMY',
  };
}
