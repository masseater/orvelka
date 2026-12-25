export const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;
const UNBIASED_BELOW = 256 - (256 % CODE_LETTERS.length);
const KEY_STRETCH_ROUNDS = 600000;

export function newCode(): string {
  let code = "";
  while (code.length < CODE_LENGTH) {
    const [b] = crypto.getRandomValues(new Uint8Array(1));
    if (b! < UNBIASED_BELOW) code += CODE_LETTERS[b! % CODE_LETTERS.length];
  }
  return code;
}

export const isCode = (v: string): boolean =>
  v.length === CODE_LENGTH && Array.from(v).every((c) => CODE_LETTERS.includes(c));

export function codeFromHash(hash: string): string | null {
  const code = new URLSearchParams(hash.replace(/^#/, "")).get("room")?.toUpperCase() ?? "";
  return isCode(code) ? code : null;
}

export const inviteLink = (code: string, page: string): string =>
  `${page.split("#")[0]}#room=${code}`;

export async function keysOf(code: string): Promise<{ room: string; secret: string }> {
  const bytes = (s: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(s);
  const base = await crypto.subtle.importKey("raw", bytes(code), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: bytes("orvelka"), iterations: KEY_STRETCH_ROUNDS },
    base,
    512,
  );
  const hex = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
  return { room: hex.slice(0, 64), secret: hex.slice(64) };
}
