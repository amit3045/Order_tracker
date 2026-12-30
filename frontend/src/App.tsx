import React from "react";

import { Layers, ArrowUpRight } from "lucide-react";
import { Operations } from "./pages/Operations";
import { Tracking } from "./pages/Tracking";

const path = location.pathname.replace(/\/$/, "");
if (!path) history.replaceState(null, "", "/track");
const operations = path === "/operation";
const tracking = !path || path === "/track";
if (tracking) document.title = "PaperTrail | Track your order";
export function App() {
  return (
    <>
      <header>
        <nav>
          <Layers color="#80e2cd" />
          PaperTrail
          {operations && (
            <a href="/track">
              Customer tracking <ArrowUpRight size={16} />
            </a>
          )}
        </nav>
      </header>
      {operations ? (
        <Operations />
      ) : tracking ? (
        <Tracking />
      ) : (
        <main>Page not found</main>
      )}
    </>
  );
}
