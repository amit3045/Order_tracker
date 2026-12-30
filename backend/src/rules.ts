export const today = "2027-01-11";
export const stages = {
  RECEIVED: "Received",
  DOCS_CHECKED: "Documents checked",
  SUBMITTED: "Submitted",
  ISSUED: "Issued",
  DELIVERED: "Delivered",
  ON_HOLD: "On hold",
};
export type Stage = keyof typeof stages;
export const services = {
  POLICE_CERT: "Police certificate",
  APOSTILLE: "Apostille",
  FINGERPRINT: "Fingerprinting",
};
const targets = { POLICE_CERT: 10, APOSTILLE: 7, FINGERPRINT: 3 };
export interface Order {
  reference: string;
  customerName: string;
  email: string;
  service: keyof typeof services;
  receivedOn: string;
  stage: Stage;
  stageSince: string;
  neededBy: string | null;
  heldFrom: Stage | null;
  holdReason: string | null;
  version: number;
}
export function addDays(start: string, count: number) {
  const day = new Date(start);
  while (count > 0) {
    day.setUTCDate(day.getUTCDate() + 1);
    if (day.getUTCDay() % 6 !== 0) count--;
  }
  return day.toISOString().slice(0, 10);
}
export function describe(o: Order) {
  const due = addDays(o.receivedOn, targets[o.service]);
  const risk =
    o.stage === "DELIVERED"
      ? "Complete"
      : due < today
        ? "Late"
        : due <= addDays(today, 2)
          ? "At risk"
          : "On track";
  const priority = o.neededBy && o.neededBy < due ? o.neededBy : due;
  return {
    ...o,
    due,
    risk,
    priority,
    prioritySource: priority < due ? "requested" : "service",
    nextStage: destination(o) ?? null,
  };
}
export type Row = ReturnType<typeof describe>;
export function shortlist(rows: Row[]) {
  return rows
    .filter((o) => o.stage !== "DELIVERED")
    .sort(
      (a, b) =>
        a.priority.localeCompare(b.priority) ||
        a.stageSince.localeCompare(b.stageSince) ||
        a.reference.localeCompare(b.reference),
    )
    .slice(0, 10);
}
const next: Partial<Record<Stage, Stage>> = {
  RECEIVED: "DOCS_CHECKED",
  DOCS_CHECKED: "SUBMITTED",
  SUBMITTED: "ISSUED",
  ISSUED: "DELIVERED",
};
export function destination(o: Order) {
  return o.stage === "ON_HOLD" ? o.heldFrom : next[o.stage];
}
export function move(o: Order, stage: Stage, reason: string) {
  if (!stage || o.stage === "DELIVERED") return null;
  if (stage === "ON_HOLD") {
    if (o.stage === "ON_HOLD" || !reason.trim()) return null;
    return { stage, heldFrom: o.stage, holdReason: reason.trim() };
  }
  if (stage !== destination(o)) return null;
  return { stage, heldFrom: null, holdReason: null };
}
