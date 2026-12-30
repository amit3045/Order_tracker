import { post } from "../api";
import React, { useEffect, useState, useRef } from "react";
import {
  CalendarDays,
  ChevronRight,
  Search,
  X,
  ListOrdered,
  Clock3,
  CircleAlert,
  Inbox,
  PauseCircle,
} from "lucide-react";
type Labels = Record<string, string>;
type Row = {
  reference: string;
  customerName: string;
  email: string;
  service: string;
  stage: string;
  stageSince: string;
  receivedOn: string;
  neededBy: string | null;
  holdReason: string | null;
  version: number;
  due: string;
  risk: string;
  priority: string;
  prioritySource: string;
  rank: number | null;
  nextStage: string | null;
};
type Dashboard = {
  orders: Row[];
  events: Change[];
  today: string;
  stages: Labels;
  services: Labels;
};
const date = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
type Change = {
  id: number;
  reference: string;
  previous: string;
  stage: string;
  actor: string;
  changedAt: string;
  reason: string | null;
};
function Details({
  o,
  stages,
  services,
  events,
  close,
  reload,
}: {
  o: Row;
  stages: Labels;
  services: Labels;
  events: Change[];
  close: () => void;
  reload: () => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const [hold, toggle] = useState(false),
    [error, report] = useState(""),
    [busy, wait] = useState(false);
  const next = o.nextStage;
  return (
    <dialog ref={dialog} onCancel={close}>
      <button className="close" aria-label="Close" onClick={close}>
        <X />
      </button>
      <small>
        {o.reference} · {services[o.service]}
      </small>
      <h2>{o.customerName}</h2>
      <p>{o.email}</p>
      <hr />
      <p>
        <b>{stages[o.stage]}</b> since {date(o.stageSince)}
      </p>
      <p>
        Received {date(o.receivedOn)} · Due {date(o.due)} · Needed by{" "}
        {o.neededBy ? date(o.neededBy) : "—"}
      </p>
      {o.stage === "ON_HOLD" && (
        <p>Hold reason — {o.holdReason || "Missing from import"}</p>
      )}
      {next && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            const fields = Object.fromEntries(new FormData(e.currentTarget));
            try {
              await post("/api/orders/" + o.reference, {
                ...fields,
                version: o.version,
                stage: hold ? "ON_HOLD" : next,
              });
              sessionStorage.setItem("actor", String(fields.actor));
              await reload();
              close();
            } catch (err) {
              report((err as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          <label>
            Your name
            <input
              name="actor"
              required
              pattern=".*\S.*"
              defaultValue={sessionStorage.getItem("actor") || ""}
            />
          </label>
          {hold && (
            <label>
              Internal hold reason
              <input name="reason" required />
            </label>
          )}
          <div className="line">
            <button disabled={busy} className="primary">
              {hold
                ? "Confirm hold"
                : (o.stage === "ON_HOLD" ? "Resume at " : "Move to ") +
                  stages[next]}
            </button>
            {o.stage !== "ON_HOLD" && (
              <button type="button" onClick={() => toggle(!hold)}>
                {hold ? "Cancel" : "Put on hold"}
              </button>
            )}
          </div>
          <p role="alert">{error}</p>
        </form>
      )}
      <hr />
      <h3>Order history</h3>
      {events.map((e) => (
        <p key={e.id}>
          <b>
            {stages[e.previous]} → {stages[e.stage]}
          </b>{" "}
          {e.reason}
          <br />
          {e.actor} · {new Date(e.changedAt).toLocaleString()}
        </p>
      ))}
      {!events.length && <p>No changes since import.</p>}
    </dialog>
  );
}

export function Operations() {
  const [data, set] = useState<Dashboard | null>(null);
  const [status, filter] = useState("All orders"),
    [stage, choose] = useState(""),
    [query, search] = useState(""),
    [focus, prioritize] = useState(false),
    [selected, open] = useState(""),
    [error, report] = useState("Loading orders…");
  async function load() {
    try {
      const r = await fetch("/api/orders");
      if (!r.ok) throw Error();
      set(await r.json());
      report("");
    } catch {
      report("Unable to load orders. Refresh to retry.");
    }
  }
  useEffect(() => {
    void load();
  }, []);
  if (!data) return <main>{error}</main>;
  const { orders, events, today, stages, services } = data;
  const cards = [
    ["All orders", Inbox],
    ["Late", CircleAlert],
    ["At risk", Clock3],
    ["On hold", PauseCircle],
  ] as const;
  const matches = (o: Row, s: string) =>
    s === "All orders" || o.risk === s || stages[o.stage] === s;
  const list = focus
    ? orders
        .filter((o) => o.rank !== null)
        .sort((a, b) => Number(a.rank) - Number(b.rank))
    : orders;
  const shown = list.filter(
    (o) =>
      matches(o, status) &&
      (!stage || stage === o.stage) &&
      [o.reference, o.customerName, o.email]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const active = orders.find((o) => o.reference === selected);
  return (
    <main>
      <div className="line spread">
        <h1>Orders</h1>
        <span className="line">
          <CalendarDays size={17} />
          {new Date(today).toLocaleDateString("en-GB", {
            dateStyle: "full",
            timeZone: "UTC",
          })}
        </span>
      </div>
      <div className="cards">
        {cards.map(([s, Icon], i) => (
          <button
            key={s}
            aria-pressed={status === s && !focus}
            onClick={() => {
              filter(s);
              prioritize(false);
              choose("");
              search("");
            }}
          >
            <i className={"c" + i}>
              <Icon size={21} />
            </i>
            <div>
              {s}
              <strong>{orders.filter((o) => matches(o, s)).length}</strong>
            </div>
          </button>
        ))}
      </div>
      <section>
        <div className="line tools">
          <div className="find">
            <Search size={17} />
            <input
              aria-label="Search orders"
              placeholder="Search orders or customers"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <select
            aria-label="Stage"
            value={stage}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">All stages</option>
            {Object.entries(stages).map(([v, s]) => (
              <option key={v} value={v}>
                {s}
              </option>
            ))}
          </select>
          <button
            className="primary"
            onClick={() => {
              prioritize(!focus);
              filter("All orders");
              choose("");
              search("");
            }}
          >
            <ListOrdered size={18} />
            {focus ? "Show all orders" : "Today’s top 10"}
          </button>
        </div>
        {focus && (
          <aside>
            Earliest deadline first, including customer requests. Ties go to the
            longest wait in the current stage.
          </aside>
        )}
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Order",
                  "Customer",
                  "Service",
                  "Stage",
                  "Due date",
                  focus ? "Priority date" : "Needed by",
                  "Status",
                  "",
                ].map((v) => (
                  <th key={v}>{v}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((o) => (
                <tr key={o.reference} onClick={() => open(o.reference)}>
                  <td>
                    <button className="link">{o.reference}</button>
                  </td>
                  <td>
                    <b>{o.customerName}</b>
                  </td>
                  <td>{services[o.service]}</td>
                  <td>{stages[o.stage]}</td>
                  <td>{date(o.due)}</td>
                  <td>
                    {focus
                      ? date(o.priority) + " · " + o.prioritySource
                      : o.neededBy
                        ? date(o.neededBy)
                        : "—"}
                  </td>
                  <td>
                    <span className="badge" data-risk={o.risk}>
                      {o.risk}
                    </span>
                  </td>
                  <td>
                    <ChevronRight size={16} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <footer>
          {error ||
            (!shown.length
              ? "No matching orders"
              : shown.length + " of " + list.length + " orders")}
        </footer>
      </section>
      {active && (
        <Details
          o={active}
          stages={stages}
          services={services}
          events={events.filter((e) => e.reference === selected)}
          reload={load}
          close={() => open("")}
        />
      )}
    </main>
  );
}
