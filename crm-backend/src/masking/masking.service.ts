import { Injectable } from '@nestjs/common';
import nlp from 'compromise';

type TokenMap = Record<string, string>;

const ENTITY_TAGS: Array<{ tag: string; prefix: string }> = [
  { tag: 'Person', prefix: 'PERSON' },
  { tag: 'Organization', prefix: 'ORG' },
  { tag: 'Money', prefix: 'MONEY' },
  { tag: 'Email', prefix: 'EMAIL' },
  { tag: 'PhoneNumber', prefix: 'PHONE' },
];

@Injectable()
export class MaskingService {
  maskText(rawText: string): { maskedText: string; tokenMap: TokenMap } {
    const tokenMap: TokenMap = {};
    const counters: Record<string, number> = {};
    const matches: Array<{ start: number; end: number; text: string; prefix: string }> = [];

    for (const { tag, prefix } of ENTITY_TAGS) {
      const doc = nlp(rawText);
      const tagged = doc.match(`#${tag}`);

      tagged.forEach((m: ReturnType<typeof doc.match>) => {
        const entityText: string = m.text();
        if (!entityText.trim()) return;

        let searchFrom = 0;
        const allOccurrences: number[] = [];
        let idx = rawText.indexOf(entityText, searchFrom);
        while (idx !== -1) {
          allOccurrences.push(idx);
          searchFrom = idx + entityText.length;
          idx = rawText.indexOf(entityText, searchFrom);
        }

        for (const pos of allOccurrences) {
          const alreadyCovered = matches.some(
            (ex) => pos < ex.end && pos + entityText.length > ex.start,
          );
          if (!alreadyCovered) {
            matches.push({ start: pos, end: pos + entityText.length, text: entityText, prefix });
          }
        }
      });
    }

    matches.sort((a, b) => a.start - b.start);

    const deduplicated: typeof matches = [];
    for (const m of matches) {
      if (!deduplicated.some((ex) => m.start < ex.end && m.end > ex.start)) {
        deduplicated.push(m);
      }
    }

    deduplicated.sort((a, b) => b.start - a.start);

    let maskedText = rawText;
    for (const { start, end, text, prefix } of deduplicated) {
      counters[prefix] = (counters[prefix] ?? 0) + 1;
      const token = `{{${prefix}_${counters[prefix]}}}`;
      tokenMap[token] = text;
      maskedText = maskedText.slice(0, start) + token + maskedText.slice(end);
    }

    return { maskedText, tokenMap };
  }

  unmaskPayload(payload: unknown, tokenMap: TokenMap): unknown {
    if (typeof payload === 'string') {
      let result = payload;
      for (const [token, original] of Object.entries(tokenMap)) {
        result = result.split(token).join(original);
      }
      result = result.replace(/\{\{[^}]+\}\}/g, 'Unknown');
      return result;
    }

    if (Array.isArray(payload)) {
      return payload.map((item) => this.unmaskPayload(item, tokenMap));
    }

    if (payload !== null && typeof payload === 'object') {
      const out: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
        out[key] = this.unmaskPayload(value, tokenMap);
      }
      return out;
    }

    return payload;
  }
}
