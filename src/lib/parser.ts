import JSZip from 'jszip';
import type { ChatMessage, ParsedChat } from '../types/chat';

export type ChatParseErrorCode =
  | 'UNSUPPORTED_FILE'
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

function detectDateOrder(matches: RawLineMatch[]): 'DMY' | 'MDY' {
  let dmyEvidence = false;
  let mdyEvidence = false;

  for (const m of matches) {
    const [p1, p2] = m.dateStr.split(/[/.-]/).map(Number);
    if (p1 > 12 && p2 <= 12) dmyEvidence = true;
    if (p2 > 12 && p1 <= 12) mdyEvidence = true;
  }

  if (mdyEvidence && !dmyEvidence) return 'MDY';
  return 'DMY';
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
 */
export function parseWhatsAppChat(rawText: string): ParsedChat {
  const lines = rawText.split('\n').map(cleanLine);

  // First pass: collect header matches to auto-detect DD/MM vs MM/DD and format
  const headerMatches: RawLineMatch[] = [];
  for (const line of lines) {
    const m = matchHeader(line);
    if (m) headerMatches.push(m);
  }

  if (headerMatches.length === 0) {
    throw new ChatParseError(
      'EMPTY_OR_UNPARSEABLE',
      "We couldn't find any WhatsApp messages in this file. Make sure it's an exported .txt or .zip chat without media."
    );
  }

  const dateOrder = detectDateOrder(headerMatches);
  const format = headerMatches[0].format;

  const messages: ChatMessage[] = [];
  let lastWasSystem = false;

  for (const line of lines) {
    const header = matchHeader(line);
    if (header) {
      const senderMatch = header.rest.match(SENDER_MSG_RE);
      if (!senderMatch) {
        // System message without "Sender: text"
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

      lastWasSystem = false;
      messages.push({
        timestamp,
        sender,
        text,
        isMedia: isMediaText(text),
        isDeleted: isDeletedText(text),
      });
    } else if (messages.length > 0 && !lastWasSystem && line.trim() !== '') {
      // Multi-line continuation of the previous user message
      const prev = messages[messages.length - 1];
      prev.text = `${prev.text}\n${line}`;
      prev.isMedia = false;
      prev.isDeleted = false;
    }
  }

  if (messages.length === 0) {
    throw new ChatParseError(
      'EMPTY_OR_UNPARSEABLE',
      "We couldn't parse any messages from this file. Check that it's a standard WhatsApp export."
    );
  }

  const uniqueSenders = Array.from(new Set(messages.map((m) => m.sender)));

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

  // Ensure chronological order
  messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  return {
    participants: [uniqueSenders[0], uniqueSenders[1]],
    messages,
    format,
    dateOrder,
  };
}

/**
 * Read a .txt or .zip file entirely in the browser and return the chat text.
 */
export async function readChatFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.txt')) {
    return file.text();
  }

  if (name.endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file);
    const txtEntries = Object.values(zip.files).filter(
      (entry) =>
        !entry.dir &&
        entry.name.toLowerCase().endsWith('.txt') &&
        !entry.name.startsWith('__MACOSX/')
    );

    if (txtEntries.length === 0) {
      throw new ChatParseError(
        'EMPTY_ZIP',
        'No .txt chat file was found inside this .zip archive.'
      );
    }

    // Prefer _chat.txt (iOS) or WhatsApp Chat... (Android)
    const preferred =
      txtEntries.find((e) => e.name.toLowerCase().endsWith('_chat.txt')) ??
      txtEntries.find((e) => e.name.toLowerCase().includes('whatsapp')) ??
      txtEntries[0];

    return preferred.async('string');
  }

  throw new ChatParseError(
    'UNSUPPORTED_FILE',
    'Please upload a .txt or .zip WhatsApp chat export.'
  );
}
