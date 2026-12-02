/**
 * Unified client-side file export, canvas capture, and safe JSON parsing utilities.
 * Eliminates duplicate Blob/Anchor download logic across studio components.
 */

export function downloadTextFile(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadBinaryFile(data: Uint8Array, filename: string, mime = 'application/octet-stream'): void {
  if (typeof document === 'undefined') return;
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const blob = new Blob([copy.buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  if (typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function sanitizeSlug(input: string, fallback = 'qolbu-project'): string {
  const slug = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
}

import type { QuarantineValidationResult } from './types';

export const QUARANTINE_MAX_BYTES = 512 * 1024;
export const QUARANTINE_MAX_DEPTH = 5;

const UNSAFE_PAYLOAD_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'script-tag', regex: /<\s*script\b/i },
  { label: 'javascript-uri', regex: /javascript\s*:/i },
  { label: 'vbscript-uri', regex: /vbscript\s*:/i },
  { label: 'inline-handler', regex: /\bon(?:error|load|click|mouseover|focus)\s*=/i },
  { label: 'eval-call', regex: /\beval\s*\(/i },
  { label: 'function-ctor', regex: /\bFunction\s*\(/ },
  { label: 'iframe-tag', regex: /<\s*iframe\b/i },
  { label: 'proto-key', regex: /"(?:__proto__|prototype)"\s*:/i },
];

const DANGEROUS_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function stripUnsafeChars(input: string, maxLen = 200): string {
  return input.replace(/[<>"'`]/g, '').trim().slice(0, maxLen);
}

export function measureObjectDepth(value: unknown, currentDepth = 0): number {
  if (value === null || typeof value !== 'object') return currentDepth;
  let max = currentDepth;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const childDepth = measureObjectDepth(value[i], currentDepth + 1);
      if (childDepth > max) max = childDepth;
    }
    return max;
  }
  const keys = Object.keys(value as Record<string, unknown>);
  for (let i = 0; i < keys.length; i++) {
    const childDepth = measureObjectDepth((value as Record<string, unknown>)[keys[i]], currentDepth + 1);
    if (childDepth > max) max = childDepth;
  }
  return max;
}

export function scanUnsafePayloadPatterns(value: unknown): string[] {
  const flagged = new Set<string>();
  const stack: unknown[] = [value];
  let visited = 0;

  while (stack.length > 0 && visited < 4096) {
    const curr = stack.pop();
    visited += 1;
    if (typeof curr === 'string') {
      for (const pat of UNSAFE_PAYLOAD_PATTERNS) {
        if (pat.regex.test(curr)) {
          flagged.add(pat.label);
        }
      }
    } else if (curr && typeof curr === 'object') {
      if (Array.isArray(curr)) {
        for (let i = 0; i < curr.length; i++) {
          stack.push(curr[i]);
        }
      } else {
        const record = curr as Record<string, unknown>;
        const keys = Object.getOwnPropertyNames(record);
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i];
          if (DANGEROUS_KEYS.has(key)) {
            flagged.add(`prototype-key:${key}`);
          }
          stack.push(record[key]);
        }
      }
    }
  }

  return Array.from(flagged);
}

export function quarantineImportJson<T = Record<string, unknown>>(
  rawJson: string,
  options: { maxBytes?: number; maxDepth?: number; allowedKeys?: string[] } = {}
): QuarantineValidationResult<T> {
  const maxBytes = options.maxBytes ?? QUARANTINE_MAX_BYTES;
  const maxDepth = options.maxDepth ?? QUARANTINE_MAX_DEPTH;
  const byteLength = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(rawJson || '').byteLength : (rawJson || '').length;

  if (!rawJson || typeof rawJson !== 'string') {
    return {
      ok: false,
      data: null,
      error: 'Empty JSON payload rejected by Quarantine.',
      depth: 0,
      byteLength,
      flaggedPatterns: ['empty-payload'],
    };
  }

  if (byteLength > maxBytes) {
    return {
      ok: false,
      data: null,
      error: `Payload (${byteLength} bytes) exceeds ${maxBytes}-byte Quarantine ceiling.`,
      depth: 0,
      byteLength,
      flaggedPatterns: ['payload-too-large'],
    };
  }

  const rawStringFlags: string[] = [];
  for (const pat of UNSAFE_PAYLOAD_PATTERNS) {
    if (pat.regex.test(rawJson)) {
      rawStringFlags.push(pat.label);
    }
  }
  if (rawStringFlags.length > 0) {
    return {
      ok: false,
      data: null,
      error: `Security Quarantine blocked unsafe pattern(s): ${rawStringFlags.join(', ')}.`,
      depth: 0,
      byteLength,
      flaggedPatterns: rawStringFlags,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      data: null,
      error: 'Malformed JSON syntax rejected by Quarantine.',
      depth: 0,
      byteLength,
      flaggedPatterns: ['malformed-json'],
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      data: null,
      error: 'Top-level JSON must be a plain object.',
      depth: 0,
      byteLength,
      flaggedPatterns: ['non-object-root'],
    };
  }

  const depth = measureObjectDepth(parsed);
  if (depth > maxDepth) {
    return {
      ok: false,
      data: null,
      error: `JSON nesting depth (${depth}) exceeds maximum allowed depth (${maxDepth}).`,
      depth,
      byteLength,
      flaggedPatterns: ['excessive-depth'],
    };
  }

  const deepFlags = scanUnsafePayloadPatterns(parsed);
  if (deepFlags.length > 0) {
    return {
      ok: false,
      data: null,
      error: `Security Quarantine blocked unsafe keys/strings: ${deepFlags.join(', ')}.`,
      depth,
      byteLength,
      flaggedPatterns: deepFlags,
    };
  }

  if (options.allowedKeys && options.allowedKeys.length > 0) {
    const allowed = new Set(options.allowedKeys);
    const filtered: Record<string, unknown> = {};
    for (const k of Object.keys(parsed as Record<string, unknown>)) {
      if (allowed.has(k)) {
        filtered[k] = (parsed as Record<string, unknown>)[k];
      }
    }
    return {
      ok: true,
      data: filtered as T,
      error: null,
      depth,
      byteLength,
      flaggedPatterns: [],
    };
  }

  return {
    ok: true,
    data: parsed as T,
    error: null,
    depth,
    byteLength,
    flaggedPatterns: [],
  };
}

