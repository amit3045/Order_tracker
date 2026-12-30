import React, { useState } from "react";
import { post } from "../api";
export function Tracking() {
  const [message, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      className="tracking"
      onChange={() => set("")}
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        set("");
        try {
          const r = await post(
            "/api/status",
            Object.fromEntries(new FormData(e.currentTarget)),
          );
          set((await r.json()).message);
        } catch (err) {
          set((err as Error).message);
        } finally {
          wait(false);
        }
      }}
    >
      <h1>Track your order</h1>
      <p>Use the details from your order confirmation.</p>
      <label>
        Order reference
        <input
          required
          name="reference"
          placeholder="PT-1001"
          disabled={busy}
        />
      </label>
      <label>
        Email address
        <input required name="email" type="email" disabled={busy} />
      </label>
      <button className="primary" disabled={busy}>
        Check status
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
