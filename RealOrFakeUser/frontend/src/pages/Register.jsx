import React, { useEffect, useMemo, useState } from "react";
import { getApiBase, getJson, postJson } from "../api.js";
import { createCapture } from "../lib/capture.js";

const TARGET_SAMPLES = 10;
const MIN_EVENTS_HINT = 40;

export default function Register() {
  const apiBase = useMemo(() => getApiBase(), []);

  const [username, setUsername] = useState("");
  const [text, setText] = useState("");
  const [out, setOut] = useState(null);
  const [status, setStatus] = useState(null);

  const [kbaQ, setKbaQ] = useState(["", "", ""]);
  const [kbaA, setKbaA] = useState(["", "", ""]);

  const capture = useMemo(() => createCapture(), []);

  const refreshStatus = async (uRaw) => {
    const u = (uRaw ?? username).trim();
    if (!u) return null;
    const s = await getJson(`/user/status/${encodeURIComponent(u)}`);
    if (s?.status === "OK") setStatus(s);
    return s;
  };

  useEffect(() => {
    if (!username.trim()) {
      setStatus(null);
      return;
    }
    const t = setTimeout(() => refreshStatus(), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  const samples = status?.samples ?? 0;
  const remaining = Math.max(0, TARGET_SAMPLES - samples);

  const resetAttempt = () => {
    capture.reset();
    setText("");
  };

  const submitSample = async () => {
    const u = username.trim();
    if (!u) return setOut({ status: "ERROR", msg: "Enter username" });

    const data = await postJson("/enroll/sample", { username: u, events: [...capture.events] });
    setOut(data);
    resetAttempt();
    await refreshStatus(u);
  };

  const saveKba = async () => {
    const u = username.trim();
    if (!u) return setOut({ status: "ERROR", msg: "Enter username" });
    const data = await postJson("/kba/set", { username: u, questions: kbaQ, answers: kbaA });
    setOut(data);
    await refreshStatus(u);
  };

  return (
    <div className="wrap">
      <div className="topbar">
        <div className="brand">
          <h1>Register</h1>
          <p>Provide 10 enrollment samples to create your typing profile</p>
        </div>
        <div className="row">
          <span className="pill">API: {apiBase.replace("http://", "")}</span>
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Step 1: Username</h2>
          <div className="field">
            <div className="label">Username</div>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g., jawad" />
          </div>

          <div className="row" style={{ marginBottom: 10 }}>
            <button className="btn" onClick={() => refreshStatus()}>
              Refresh
            </button>
            <span className="pill">
              Samples: {samples} / {TARGET_SAMPLES}
            </span>
            <span className="pill">Remaining: {remaining}</span>
            <span className="pill">Model: {status?.has_model ? "ready" : "not ready"}</span>
            <span className="pill">KBA: {status?.has_kba ? "set" : "not set"}</span>
          </div>

          <h2>Step 2: Type and submit samples</h2>
          <div className="sub">
            For best accuracy, type the same phrase each time. The backend needs {TARGET_SAMPLES} samples before the model
            is considered ready.
          </div>

          <div className="field">
            <div className="label">Typing box (capturing keydown/keyup/paste)</div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={capture.onKeyDown}
              onKeyUp={capture.onKeyUp}
              onPaste={capture.onPaste}
              placeholder="Type a couple sentences consistently..."
            />
          </div>

          <div className="row">
            <button className="btn primary" onClick={submitSample} disabled={!username.trim() || capture.events.length < MIN_EVENTS_HINT || remaining <= 0}>
              Submit sample ({remaining > 0 ? remaining : 0} left)
            </button>
            <button className="btn danger" onClick={resetAttempt}>
              Reset attempt
            </button>
            <span className="pill" title="Captured events for this one sample">
              Events: {capture.events.length} (min ~{MIN_EVENTS_HINT})
            </span>
          </div>
        </div>

        <div className="card">
          <h2>Optional: Set KBA (security questions)</h2>
          <div className="sub">Used only if the model is not confident during login.</div>

          {[0, 1, 2].map((i) => (
            <div className="field" key={`q-${i}`}>
              <div className="label">Question {i + 1}</div>
              <input value={kbaQ[i]} onChange={(e) => setKbaQ((p) => p.map((v, idx) => (idx === i ? e.target.value : v)))} placeholder="Question" />
            </div>
          ))}
          {[0, 1, 2].map((i) => (
            <div className="field" key={`a-${i}`}>
              <div className="label">Answer {i + 1}</div>
              <input value={kbaA[i]} onChange={(e) => setKbaA((p) => p.map((v, idx) => (idx === i ? e.target.value : v)))} placeholder="Answer" />
            </div>
          ))}

          <div className="row">
            <button className="btn" onClick={saveKba} disabled={!username.trim()}>
              Save KBA
            </button>
          </div>

          <div style={{ marginTop: 14 }}>
            <h2>Response</h2>
            <pre>{JSON.stringify(out, null, 2)}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}

