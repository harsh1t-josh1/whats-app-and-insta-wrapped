import JSZip from 'jszip';
import type { ChatMessage, ParsedChat } from '../types/chat';

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export type ChatParseErrorCode =
  | 'UNSUPPORTED_FILE'
  | 'FILE_TOO_LARGE'
  | 'EMPTY_ZIP'
  | 'EMPTY_OR_UNPARSEABLE'
  | 'GROUP_CHAT'
  | 'SINGLE_PARTICIPANT';

export class ChatParseError extends Error {
  code: ChatParseErrorCode;

  constructor(code: ChatParseErrorCode, message: string) {
    super(message);
    this.name = 'ChatParseError';
    this.code = code;
  }
}

const ANDROID_RE =
  /^(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}),\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\s+-\s+(.+)$/;
const IPHONE_RE =
  /^\[(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}),\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\]\s+(.+)$/;

const SENDER_MSG_RE = /^([^:]+?):\s([\s\S]*)$/;

const MEDIA_PATTERNS = [
  /^<media omitted>$/i,
  /^image omitted$/i,
  /^video omitted$/i,
  /^audio omitted$/i,
  /^sticker omitted$/i,
  /^gif omitted$/i,
  /^document omitted$/i,
  /^contact card omitted$/i,
  /^<attached:\s*[^>]+>$/i,
];

const DELETED_PATTERNS = [
  /^this message was deleted\.?$/i,
  /^you deleted this message\.?$/i,
];

const SYSTEM_CONTENT_PATTERNS = [
  /messages and calls are end-to-end encrypted/i,
  /your security code with .* changed/i,
  /missed voice call/i,
  /missed video call/i,
  /waiting for this message/i,
];

/**
 * Strip invisible directional/BOM characters and normalize narrow/non-breaking spaces.
 */
export function cleanLine(line: string): string {
  return line
    .replace(/[\u200e\u200f\ufeff\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[\u202f\u00a0]/g, ' ')
    .replace(/\r$/, '');
}

interface RawLineMatch {
  format: 'android' | 'iphone';
  dateStr: string;
  timeStr: string;
  rest: string;
}

function matchHeader(line: string): RawLineMatch | null {
  const iphone = line.match(IPHONE_RE);
  if (iphone) {
    return {
      format: 'iphone',
      dateStr: iphone[1],
      timeStr: iphone[2],
      rest: iphone[3],
    };
  }
  const android = line.match(ANDROID_RE);
  if (android) {
    return {
      format: 'android',
      dateStr: android[1],
      timeStr: android[2],
      rest: android[3],
    };
  }
  return null;
}

function detectDateOrderFromRaw(rawText: string): {
  dateOrder: 'DMY' | 'MDY';
  format: 'android' | 'iphone' | null;
} {
  let dmyEvidence = false;
  let mdyEvidence = false;
  let format: 'android' | 'iphone' | null = null;
  let scannedHeaders = 0;

  let pos = 0;
  const len = rawText.length;
  while (pos < len && scannedHeaders < 1000) {
    const nextNl = rawText.indexOf('\n', pos);
    const end = nextNl === -1 ? len : nextNl;
    const line = cleanLine(rawText.slice(pos, end));
    pos = end + 1;

    const m = matchHeader(line);
    if (!m) continue;
    if (!format) format = m.format;
    scannedHeaders += 1;

    const [p1, p2] = m.dateStr.split(/[/.-]/).map(Number);
    if (p1 > 12 && p2 <= 12) dmyEvidence = true;
    if (p2 > 12 && p1 <= 12) mdyEvidence = true;

    if (dmyEvidence && !mdyEvidence) break;
    if (mdyEvidence && !dmyEvidence) break;
  }

  return {
    dateOrder: mdyEvidence && !dmyEvidence ? 'MDY' : 'DMY',
    format,
  };
}

function parseTimestamp(dateStr: string, timeStr: string, dateOrder: 'DMY' | 'MDY'): Date | null {
  const parts = dateStr.split(/[/.-]/).map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

  const [p1, p2, rawYear] = parts;
  const day = dateOrder === 'DMY' ? p1 : p2;
  const month = dateOrder === 'DMY' ? p2 : p1;
  const year = rawYear < 100 ? 2000 + rawYear : rawYear;

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const timeMatch = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([APap][Mm]))?$/);
  if (!timeMatch) return null;

  let hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  const seconds = timeMatch[3] ? Number(timeMatch[3]) : 0;
  const meridiem = timeMatch[4]?.toUpperCase();

  if (meridiem === 'AM') {
    if (hours === 12) hours = 0;
  } else if (meridiem === 'PM') {
    if (hours < 12) hours += 12;
  }

  if (hours > 23 || minutes > 59 || seconds > 59) return null;

  return new Date(year, month - 1, day, hours, minutes, seconds);
}

function isMediaText(text: string): boolean {
  const trimmed = text.trim();
  return MEDIA_PATTERNS.some((re) => re.test(trimmed));
}

function isDeletedText(text: string): boolean {
  const trimmed = text.trim();
  return DELETED_PATTERNS.some((re) => re.test(trimmed));
}

function isSystemMessage(text: string): boolean {
  return SYSTEM_CONTENT_PATTERNS.some((re) => re.test(text));
}

/**
 * Parse raw WhatsApp exported chat text into structured messages.
 * Streams line-by-line via indexOf to handle large (up to 50 MB) exports efficiently.
 */
export function parseWhatsAppChat(
  rawText: string,
  onProgress?: (fraction: number) => void
): ParsedChat {
  const { dateOrder, format } = detectDateOrderFromRaw(rawText);

  if (!format) {
    throw new ChatParseError(
      'EMPTY_OR_UNPARSEABLE',
      "We couldn't find any WhatsApp messages in this file. Make sure it's an exported .txt or .zip chat without media."
    );
  }

  const messages: ChatMessage[] = [];
  let lastWasSystem = false;
  let needsSort = false;
  let prevTime = -Infinity;

  const totalLen = rawText.length;
  let pos = 0;
  let lineCount = 0;

  while (pos < totalLen) {
    const nextNl = rawText.indexOf('\n', pos);
    const end = nextNl === -1 ? totalLen : nextNl;
    const line = cleanLine(rawText.slice(pos, end));
    pos = end + 1;
    lineCount += 1;

    if (onProgress && lineCount % 25000 === 0) {
      onProgress(Math.min(1, pos / totalLen));
    }

    const header = matchHeader(line);
    if (header) {
      const senderMatch = header.rest.match(SENDER_MSG_RE);
      if (!senderMatch) {
        lastWasSystem = true;
        continue;
      }

      const sender = senderMatch[1].trim();
      const text = senderMatch[2];

      if (!sender || isSystemMessage(text)) {
        lastWasSystem = true;
        continue;
      }

      const timestamp = parseTimestamp(header.dateStr, header.timeStr, dateOrder);
      if (!timestamp) {
        lastWasSystem = true;
        continue;
      }

      const timeMs = timestamp.getTime();
      if (timeMs < prevTime) needsSort = true;
      prevTime = timeMs;

      lastWasSystem = false;
      messages.push({
        timestamp,
        sender,
        text,
        isMedia: isMediaText(text),
        isDeleted: isDeletedText(text),
      });
    } else if (messages.length > 0 && !lastWasSystem && line.trim() !== '') {
      const prev = messages[messages.length - 1];
      prev.text = `${prev.text}\n${line}`;
      prev.isMedia = false;
      prev.isDeleted = false;
    }
  }

  if (onProgress) onProgress(1);

  if (messages.length === 0) {
    throw new ChatParseError(
      'EMPTY_OR_UNPARSEABLE',
      "We couldn't parse any messages from this file. Check that it's a standard WhatsApp export."
    );
  }

  const senderSet = new Set<string>();
  for (let i = 0; i < messages.length; i++) {
    senderSet.add(messages[i].sender);
    if (senderSet.size > 2) break;
  }

  // Count full unique senders if > 2 for accurate error message
  const uniqueSenders =
    senderSet.size > 2
      ? Array.from(new Set(messages.map((m) => m.sender)))
      : Array.from(senderSet);

  if (uniqueSenders.length > 2) {
    throw new ChatParseError(
      'GROUP_CHAT',
      `Looks like a group chat with ${uniqueSenders.length} people! Group Wrapped is coming soon — Version 1 is built for two-person chats.`
    );
  }

  if (uniqueSenders.length < 2) {
    throw new ChatParseError(
      'SINGLE_PARTICIPANT',
      'We only found messages from one person in this export. Try uploading a two-person chat!'
    );
  }

  if (needsSort) {
    messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  return {
    participants: [uniqueSenders[0], uniqueSenders[1]],
    messages,
    format,
    dateOrder,
  };
}

export type ChatFileKind = 'whatsapp-txt' | 'instagram-json' | 'instagram-html';

/**
 * Read a .txt, .json, .html, or .zip file (up to 50 MB) entirely in the browser.
 */
export async function readChatFileWithKind(
  file: File
): Promise<{ text: string; kind: ChatFileKind }> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new ChatParseError(
      'FILE_TOO_LARGE',
      'This file is larger than 50 MB. Please export the chat without media and try again.'
    );
  }

  const name = file.name.toLowerCase();

  if (name.endsWith('.txt')) {
    return { text: await file.text(), kind: 'whatsapp-txt' };
  }
  if (name.endsWith('.json')) {
    return { text: await file.text(), kind: 'instagram-json' };
  }
  if (name.endsWith('.html') || name.endsWith('.htm')) {
    return { text: await file.text(), kind: 'instagram-html' };
  }

  if (name.endsWith('.zip')) {
    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);
    const entries = Object.values(zip.files).filter(
      (entry) => !entry.dir && !entry.name.startsWith('__MACOSX/')
    );

    const txtEntries = entries.filter((e) => e.name.toLowerCase().endsWith('.txt'));
    if (txtEntries.length > 0) {
      const preferred =
        txtEntries.find((e) => e.name.toLowerCase().endsWith('_chat.txt')) ??
        txtEntries.find((e) => e.name.toLowerCase().includes('whatsapp')) ??
        txtEntries[0];
      return { text: await preferred.async('string'), kind: 'whatsapp-txt' };
    }

    const jsonEntries = entries.filter((e) => e.name.toLowerCase().endsWith('.json'));
    if (jsonEntries.length > 0) {
      const preferred =
        jsonEntries.find((e) => /message_1\.json$/i.test(e.name)) ?? jsonEntries[0];
      return { text: await preferred.async('string'), kind: 'instagram-json' };
    }

    const htmlEntries = entries.filter((e) => /\.html?$/i.test(e.name));
    if (htmlEntries.length > 0) {
      const preferred =
        htmlEntries.find((e) => /message_1\.html?$/i.test(e.name)) ?? htmlEntries[0];
      return { text: await preferred.async('string'), kind: 'instagram-html' };
    }

    throw new ChatParseError(
      'EMPTY_ZIP',
      'No .txt, .json, or .html chat file was found inside this .zip archive.'
    );
  }

  throw new ChatParseError(
    'UNSUPPORTED_FILE',
    'Please upload a .txt, .zip, .json, or .html chat export.'
  );
}

/**
 * Read a .txt or .zip file (up to 50 MB) entirely in the browser and return the chat text.
 */
export async function readChatFile(file: File): Promise<string> {
  const { text } = await readChatFileWithKind(file);
  return text;
}
