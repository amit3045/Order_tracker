import express from "express";
import { openDatabase } from "./database";
import {
  describe,
  move,
  today,
  stages,
  services,
  shortlist,
  type Order,
} from "./rules";
const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const messages = {
  RECEIVED: "We received your order. We’ll check your documents next.",
  DOCS_CHECKED: "We checked your documents and are preparing your application.",
  SUBMITTED:
    "Your application has been submitted. We’re waiting for the issuing office.",
  ISSUED: "Your document has been issued. Delivery is next.",
  DELIVERED: "Your document has been delivered.",
  ON_HOLD:
    "Your order is paused. Please contact the support team for next steps.",
};

export function setup(file: string) {
  const db = openDatabase(file);
  const app = express();
  app.use(express.json({ limit: "8kb" }));
  app.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.post("/api/status", (req, res) => {
    const row = db
      .prepare("SELECT stage FROM orders WHERE reference=? AND email=?")
      .get(
        clean(req.body?.reference).toUpperCase(),
        clean(req.body?.email).toLowerCase(),
      );
    if (!row)
      return res
        .status(404)
        .json({ error: "Check your order reference and email address." });
    res.json({ message: messages[row.stage as Order["stage"]] });
  });
  app.get("/api/orders", (_req, res) => {
    const rows = db
      .prepare("SELECT * FROM orders ORDER BY reference")
      .all() as unknown as Order[];
    const orders = rows.map(describe);
    const picks = shortlist(orders);
    res.json({
      today,
      stages,
      services,
      orders: orders.map((order) => ({
        ...order,
        rank: picks.includes(order) ? picks.indexOf(order) + 1 : null,
      })),
      events: db.prepare("SELECT * FROM events ORDER BY id DESC").all(),
    });
  });
  app.post("/api/orders/:ref", (req, res) => {
    const { actor, stage, reason, version } = req.body ?? {};
    const o = db
      .prepare("SELECT * FROM orders WHERE reference=?")
      .get(req.params.ref) as unknown as Order | undefined;
    if (!o) return res.sendStatus(404);
    if (o.version !== version)
      return res
        .status(409)
        .json({ error: "Order changed. Refresh to see the latest version." });
    const change = move(o, stage, clean(reason));
    if (!clean(actor) || !change)
      return res
        .status(400)
        .json({ error: "Check your name, stage and hold reason." });
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = db
        .prepare(
          "UPDATE orders SET stage=?,stageSince=?,heldFrom=?,holdReason=?,version=version+1 WHERE reference=? AND version=?",
        )
        .run(
          change.stage,
          today,
          change.heldFrom,
          change.holdReason,
          o.reference,
          version,
        );
      if (!result.changes) {
        db.exec("ROLLBACK");
        return res.sendStatus(409);
      }
      db.prepare(
        "INSERT INTO events(reference,previous,stage,reason,actor,changedAt) VALUES(?,?,?,?,?,?)",
      ).run(
        o.reference,
        o.stage,
        change.stage,
        change.holdReason,
        clean(actor),
        new Date().toISOString(),
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    res.sendStatus(204);
  });
  return { app, db };
}
