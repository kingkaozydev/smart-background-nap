const WINDOWS_1252_BYTES = new Map<string, number>([
  ["€", 0x80], ["‚", 0x82], ["ƒ", 0x83], ["„", 0x84], ["…", 0x85],
  ["†", 0x86], ["‡", 0x87], ["ˆ", 0x88], ["‰", 0x89], ["Š", 0x8a],
  ["‹", 0x8b], ["Œ", 0x8c], ["Ž", 0x8e], ["‘", 0x91], ["’", 0x92],
  ["“", 0x93], ["”", 0x94], ["•", 0x95], ["–", 0x96], ["—", 0x97],
  ["˜", 0x98], ["™", 0x99], ["š", 0x9a], ["›", 0x9b], ["œ", 0x9c],
  ["ž", 0x9e], ["Ÿ", 0x9f]
]);

const MOJIBAKE_MARKERS = /(?:Ã.|Â.|â.|ð.|Ð.|Ñ.|\uFFFD)/u;
const HTML_ENTITY = /&(?:#(\d{1,7})|#x([\da-f]{1,6})|(amp|apos|gt|lt|nbsp|quot));/giu;
const INVISIBLE_CONTROLS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200d\u2060\ufeff]/gu;
const decoder = new TextDecoder("utf-8", { fatal: true });

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: "\""
};

function markerCount(value: string): number {
  return Array.from(value.matchAll(/(?:Ã|Â|â|ð|Ð|Ñ|\uFFFD)/gu)).length;
}

function decodeWindows1252AsUtf8(value: string): string | undefined {
  const bytes: number[] = [];

  for (const character of value) {
    const mapped = WINDOWS_1252_BYTES.get(character);
    if (mapped !== undefined) {
      bytes.push(mapped);
      continue;
    }

    const codePoint = character.codePointAt(0);
    if (codePoint === undefined || codePoint > 0xff) return undefined;
    bytes.push(codePoint);
  }

  try {
    return decoder.decode(Uint8Array.from(bytes));
  } catch {
    return undefined;
  }
}

function decodeHtmlEntities(value: string): string {
  let current = value;

  for (let pass = 0; pass < 2; pass += 1) {
    const decoded = current.replace(HTML_ENTITY, (entity, decimal: string | undefined, hexadecimal: string | undefined, named: string | undefined) => {
      if (named) return NAMED_ENTITIES[named.toLowerCase()] ?? entity;

      const codePoint = Number.parseInt(decimal ?? hexadecimal ?? "", hexadecimal ? 16 : 10);
      if (!Number.isInteger(codePoint) || codePoint <= 0 || codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) return entity;

      try {
        return String.fromCodePoint(codePoint);
      } catch {
        return entity;
      }
    });

    if (decoded === current) break;
    current = decoded;
  }

  return current;
}

export function normalizeSmartNapText(value: string): string {
  let current = decodeHtmlEntities(value).replace(INVISIBLE_CONTROLS, "");
  if (!MOJIBAKE_MARKERS.test(current)) return current;

  for (let pass = 0; pass < 2; pass += 1) {
    const decoded = decodeWindows1252AsUtf8(current);
    if (!decoded || markerCount(decoded) >= markerCount(current)) break;
    current = decoded;
  }

  return current;
}

export function normalizeSmartNapPayload<T>(value: T): T {
  const seen = new WeakMap<object, unknown>();

  function visit(current: unknown): unknown {
    if (typeof current === "string") return normalizeSmartNapText(current);
    if (!current || typeof current !== "object") return current;

    const cached = seen.get(current);
    if (cached !== undefined) return cached;

    if (Array.isArray(current)) {
      const result: unknown[] = [];
      seen.set(current, result);
      current.forEach(item => result.push(visit(item)));
      return result;
    }

    const result: Record<string, unknown> = {};
    seen.set(current, result);
    Object.entries(current).forEach(([key, item]) => {
      result[key] = visit(item);
    });
    return result;
  }

  return visit(value) as T;
}
