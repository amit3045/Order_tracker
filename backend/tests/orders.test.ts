import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { setup } from "../src/routes";
import { addDays, describe, shortlist, type Order } from "../src/rules";
const { app } = setup(":memory:");
const api = request(app);
test("weekends, year rollover and holidays", () => {
  assert.equal(addDays("2027-01-08", 2), "2027-01-12");
  assert.equal(addDays("2027-01-02", 1), "2027-01-04");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});
test("both risk boundaries and completed orders", () => {
  const risk = (receivedOn: string, stage = "RECEIVED") =>
    describe({ receivedOn, stage, service: "FINGERPRINT" } as Order).risk;
  assert.equal(risk("2027-01-05"), "Late");
  assert.equal(risk("2027-01-06"), "At risk");
  assert.equal(risk("2027-01-08"), "At risk");
  assert.equal(risk("2027-01-11"), "On track");
  assert.equal(risk("2027-01-06", "DELIVERED"), "Complete");
});
test("shortlist preserves separate references and prioritizes customer deadlines", async () => {
  const { orders } = (await api.get("/api/orders")).body;
  const list = shortlist(orders);
  assert.equal(list.length, 10);
  assert.ok(list.every((o) => o.stage !== "DELIVERED"));
  assert.deepEqual(
    list.filter((o) => o.customerName === "Priya Nair").map((o) => o.reference),
    ["PT-1007", "PT-1008"],
  );
  assert.equal(
    list.find((o) => o.reference === "PT-1007")?.priority,
    "2027-01-12",
  );
});
test("lookup normalizes inputs, suppresses private fields and rejects mismatches", async () => {
  await api
    .post("/api/status")
    .send({ reference: " pt-1003 ", email: " MEI.TANAKA@example.com " })
    .expect(200);
  const held = await api
    .post("/api/status")
    .send({ reference: "PT-1004", email: "lucas.pereira@example.com" })
    .expect(200);
  assert.deepEqual(Object.keys(held.body), ["message"]);
  assert.doesNotMatch(held.body.message, /passport/i);
  await api
    .post("/api/status")
    .send({ reference: "PT-1004", email: "mei.tanaka@example.com" })
    .expect(404);
});
test("direct API enforces holds, exact return, attribution, stale writes and delivery", async () => {
  const send = (
    stage: string,
    version: number,
    reason = "",
    actor = "Jo",
    ref = "PT-1002",
  ) => api.post("/api/orders/" + ref).send({ stage, actor, reason, version });
  await send("ISSUED", 0).expect(400);
  await send("SUBMITTED", 0, "", " ").expect(400);
  await send("ON_HOLD", 0, " ").expect(400);
  await send("ON_HOLD", 0, "Verify ID").expect(204);
  await send("ON_HOLD", 1, "Again").expect(400);
  await send("SUBMITTED", 1).expect(400);
  await send("DOCS_CHECKED", 1).expect(204);
  await send("SUBMITTED", 0).expect(409);
  await send("SUBMITTED", 2).expect(204);
  await send("ON_HOLD", 0, "Reason", "Jo", "PT-1005").expect(400);
  const { events } = (await api.get("/api/orders")).body;
  assert.equal(events.length, 3);
  assert.equal(events[2].reason, "Verify ID");
  assert.equal(events[1].actor, "Jo");
});

test("dashboard receives stage options and ten ranked orders from Express", async () => {
  const { body } = await api.get("/api/orders").expect(200);
  const ranks = body.orders
    .map((o: { rank: number | null }) => o.rank)
    .filter(Boolean)
    .sort((a: number, b: number) => a - b);
  assert.deepEqual(ranks, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const held = body.orders.find((o: Order) => o.reference === "PT-1004");
  assert.equal(body.stages[held.nextStage], "Received");
  assert.equal(
    body.orders.find((o: Order) => o.reference === "PT-1005").nextStage,
    null,
  );
});
