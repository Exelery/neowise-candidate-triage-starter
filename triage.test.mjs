import assert from "node:assert/strict";
import { test } from "node:test";

const url = "http://127.0.0.1:3000/api/triage";

function request(body) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    signal: AbortSignal.timeout(2000),
  });
}

test("returns a topic and draft for a valid request", async () => {
  const response = await request(JSON.stringify({ text: "Когда доставка?" }));
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.status, "ready");
  assert.equal(data.topic, "delivery");
  assert.ok(typeof data.draft === "string" && data.draft.trim());
});

for (const body of ["", "{", "null", "{}", '{"text":null}', '{"text":42}', '{"text":"  "}']) {
  test(`rejects invalid input ${JSON.stringify(body)}`, async () => {
    const response = await request(body);
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { status: "invalid_input" });
  });
}

for (const marker of ["timeout", "error", "bad-json", "bad-topic", "empty-draft"]) {
  test(`falls back to manual review for [${marker}]`, async () => {
    const started = performance.now();
    const response = await request(JSON.stringify({ text: `[${marker}]` }));
    if (marker === "timeout") {
      const elapsed = performance.now() - started;
      // Allow HTTP and scheduling overhead while staying below the mock's 1200 ms delay.
      assert.ok(elapsed < 800, `Timeout response took ${Math.round(elapsed)} ms`);
    }
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: "manual_review",
      topic: null,
      draft: null,
    });
  });
}
