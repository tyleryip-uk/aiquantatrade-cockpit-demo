import { test } from "node:test";
import assert from "node:assert/strict";
import { BodyTooLargeError, parseQuestion, readBodyWithLimit } from "./request";

function post(body: BodyInit | null, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/summary", { method: "POST", body, headers });
}

test("reads a body within the limit", async () => {
  assert.equal(await readBodyWithLimit(post('{"question":"hi"}'), 100), '{"question":"hi"}');
  assert.equal(await readBodyWithLimit(post(null), 100), "");
});

test("rejects a body over the limit by its declared length", async () => {
  await assert.rejects(
    readBodyWithLimit(post("x", { "content-length": "5000" }), 100),
    BodyTooLargeError,
  );
});

test("rejects a streamed body over the limit without a declared length", async () => {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < 10; i++) controller.enqueue(new Uint8Array(50));
      controller.close();
    },
  });
  const request = new Request("http://localhost/api/summary", {
    method: "POST",
    body: stream,
    // Required by Node's fetch for a streamed request body.
    duplex: "half",
  } as RequestInit);
  await assert.rejects(readBodyWithLimit(request, 100), BodyTooLargeError);
});

test("multi-byte characters split across chunks decode correctly", async () => {
  const bytes = new TextEncoder().encode("£€");
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes.slice(0, 1));
      controller.enqueue(bytes.slice(1));
      controller.close();
    },
  });
  const request = new Request("http://localhost/", {
    method: "POST",
    body: stream,
    duplex: "half",
  } as RequestInit);
  assert.equal(await readBodyWithLimit(request, 100), "£€");
});

test("parseQuestion returns the trimmed-to-length question or undefined", () => {
  assert.equal(parseQuestion('{"question":"Is anything unprotected?"}', 300), "Is anything unprotected?");
  assert.equal(parseQuestion(`{"question":"${"x".repeat(400)}"}`, 300)?.length, 300);
  assert.equal(parseQuestion("", 300), undefined);
  assert.equal(parseQuestion("not json", 300), undefined);
  assert.equal(parseQuestion("null", 300), undefined);
  assert.equal(parseQuestion('{"question":42}', 300), undefined);
});
