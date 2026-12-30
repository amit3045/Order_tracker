import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import type { Order } from "./rules";
export function openDatabase(file: string) {
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS orders(
 reference TEXT PRIMARY KEY, customerName TEXT, email TEXT, service TEXT, receivedOn TEXT,
 stage TEXT, stageSince TEXT, neededBy TEXT, heldFrom TEXT, holdReason TEXT, version INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS events(
 id INTEGER PRIMARY KEY, reference TEXT REFERENCES orders(reference), previous TEXT, stage TEXT, reason TEXT, actor TEXT, changedAt TEXT);`);
  const insert = db.prepare(
    "INSERT INTO orders VALUES(?,?,?,?,?,?,?,?,?,?,0) ON CONFLICT(reference) DO NOTHING",
  );
  const data: Order[] = JSON.parse(
    readFileSync(new URL("../data/orders.json", import.meta.url), "utf8"),
  );
  for (const o of data)
    insert.run(
      o.reference,
      o.customerName,
      o.email.trim().toLowerCase(),
      o.service,
      o.receivedOn,
      o.stage,
      o.stageSince,
      o.neededBy,
      o.heldFrom,
      o.holdReason,
    );
  return db;
}
