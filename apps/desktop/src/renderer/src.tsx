import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { InitializeResult } from "@codic/protocol";
import "./styles.css";

type ConnectionState =
  | { status: "connecting" }
  | { status: "connected"; handshake: InitializeResult }
  | { status: "failed"; message: string };

function App(): React.JSX.Element {
  const [connection, setConnection] = useState<ConnectionState>({
    status: "connecting",
  });

  useEffect(() => {
    let active = true;
    window.codic.initializeAgent().then(
      (handshake) => active && setConnection({ status: "connected", handshake }),
      (error: unknown) => {
        if (active) {
          setConnection({
            status: "failed",
            message: error instanceof Error ? error.message : "Agent initialization failed",
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const connected = connection.status === "connected";
  const title =
    connection.status === "connecting"
      ? "Connecting agent"
      : connected
        ? "Agent connected"
        : "Agent unavailable";

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand" aria-label="Codic">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>Codic</span>
        </div>
        <div className={`status ${connection.status}`}>
          <span className="status-dot" aria-hidden="true" />
          {connected ? "Connected" : connection.status === "connecting" ? "Connecting" : "Offline"}
        </div>
      </header>

      <main>
        <section className="connection-heading" aria-labelledby="connection-title">
          <p className="section-label">LOCAL AGENT</p>
          <h1 id="connection-title">{title}</h1>
          {connection.status === "failed" && <p className="error-message">{connection.message}</p>}
        </section>

        <section className={`protocol-track ${connected ? "is-connected" : ""}`} aria-label="Process connection">
          <div className="endpoint">
            <span className="endpoint-index">01</span>
            <strong>Desktop</strong>
            <small>Sandboxed renderer</small>
          </div>
          <div className="track" aria-hidden="true">
            <span className="track-line" />
            <span className="signal" />
          </div>
          <div className="endpoint endpoint-right">
            <span className="endpoint-index">02</span>
            <strong>Agent</strong>
            <small>Independent process</small>
          </div>
        </section>

        {connected && (
          <section className="connection-details" aria-label="Connection details">
            <dl>
              <div><dt>Protocol</dt><dd>{connection.handshake.protocolVersion}</dd></div>
              <div><dt>Agent</dt><dd>{connection.handshake.server.name}</dd></div>
              <div><dt>Version</dt><dd>{connection.handshake.server.version}</dd></div>
              <div><dt>Platform</dt><dd>{connection.handshake.platform.os} / {connection.handshake.platform.arch}</dd></div>
            </dl>
          </section>
        )}
      </main>

      <footer>
        <span>Protocol {connected ? connection.handshake.protocolVersion : "pending"}</span>
        <span>Local session</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
