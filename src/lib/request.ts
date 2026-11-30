// Helpers for reading untrusted request bodies.

export class BodyTooLargeError extends Error {
  constructor(maxBytes: number) {
    super(`Request body is larger than ${maxBytes} bytes`);
    this.name = "BodyTooLargeError";
  }
}

/**
 * Reads the body as text, stopping as soon as it exceeds `maxBytes` so a huge upload is never
 * buffered in full. Throws BodyTooLargeError when the limit is exceeded.
 */
export async function readBodyWithLimit(request: Request, maxBytes: number): Promise<string> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) throw new BodyTooLargeError(maxBytes);
  if (!request.body) return "";

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > maxBytes) {
      await reader.cancel();
      throw new BodyTooLargeError(maxBytes);
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/** Returns the `question` field of a JSON body, or undefined for an empty or invalid body. */
export function parseQuestion(body: string, maxLength: number): string | undefined {
  if (body.trim() === "") return undefined;
  try {
    const parsed: unknown = JSON.parse(body);
    if (typeof parsed !== "object" || parsed === null) return undefined;
    const question = (parsed as { question?: unknown }).question;
    return typeof question === "string" ? question.slice(0, maxLength) : undefined;
  } catch {
    return undefined;
  }
}
