import React, { useEffect, useMemo, useState } from "react";
import { getApiBase, getJson, postJson } from "../api.js";
import { createCapture } from "../lib/capture.js";

const MIN_EVENTS_HINT = 40;

export default function Login() {
  const apiBase = useMemo(() => getApiBase(), []);
  const capture = useMemo(() => createCapture(), []);

  const [username, setUsername] = useState("");
  const [text, setText] = useState("");
  const [status, setStatus] = useState(null);
  const [out, setOut] = useState(null);

  const [pendingToken, setPendingToken] = useState(null);
  const [questions, setQuestions] = useState(["", "", ""]);
  const [answers, setAnswers] = useState(["", "", ""]);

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

  const resetAttempt = () => {
    capture.reset();
    setText("");
  };

  const authenticate = async () => {
    const u = username.trim();
    if (!u) return setOut({ status: "ERROR", msg: "Enter username" });
    const data = await postJson("/auth/attempt", { username: u, events: [...capture.events] });
    setOut(data);

    if (data?.status === "KBA_REQUIRED") {
      setPendingToken(data.token || null);
      setQuestions(Array.isArray(data.questions) ? data.questions.slice(0, 3) : ["", "", ""]);
      setAnswers(["", "", ""]);
    } else {
      setPendingToken(null);
      setQuestions(["", "", ""]);
      setAnswers(["", "", ""]);
    }

    resetAttempt();
    await refreshStatus(u);
  };

  const submitKba = async () => {
    if (!pendingToken) return;
    const payload = { token: pendingToken, a1: answers[0], a2: answers[1], a3: answers[2] };
    const data = await postJson("/auth/kba", payload);
    setOut(data);
    if (data?.status === "ALLOW") {
      setPendingToken(null);
      setQuestions(["", "", ""]);
      setAnswers(["", "", ""]);
    }
    await refreshStatus(username);
  };

  return (
    <div className="wrap">
      <div className="topbar">
        <div className="brand">
          <h1>Login</h1>
          <p>Authenticate using keystroke dynamics (with KBA fallback)</p>
        </div>
        <div className="row">
          <span className="pill">API: {apiBase.replace("http://", "")}</span>
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Username</h2>
          <div className="field">
            <div className="label">Username</div>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g., jawad" />
          </div>

          <div className="row" style={{ marginBottom: 10 }}>
            <button className="btn" onClick={() => refreshStatus()}>
              Refresh
            </button>
            <span className="pill">Samples: {status?.samples ?? "—"} / 10</span>
            <span className="pill">Model: {status?.has_model ? "ready" : "not ready"}</span>
            <span className="pill">KBA: {status?.has_kba ? "set" : "not set"}</span>
          </div>

          <h2>Type and authenticate</h2>
          <div className="sub">Type naturally, then click Authenticate.</div>

          <div className="field">
            <div className="label">Typing box (capturing keydown/keyup/paste)</div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={capture.onKeyDown}
              onKeyUp={capture.onKeyUp}
              onPaste={capture.onPaste}
              placeholder="Type here..."
            />
          </div>

          <div className="row">
            <button className="btn primary" onClick={authenticate} disabled={!username.trim() || capture.events.length < MIN_EVENTS_HINT}>
              Authenticate
            </button>
            <button className="btn danger" onClick={resetAttempt}>
              Reset attempt
            </button>
            <span className="pill">
              Events: {capture.events.length} (min ~{MIN_EVENTS_HINT})
            </span>
          </div>

          {pendingToken ? (
            <div style={{ marginTop: 14 }}>
              <h2>KBA required</h2>
              <div className="sub">Model confidence was low. Answer these questions to continue.</div>
              {questions.map((q, idx) => (
                <div className="field" key={idx}>
                  <div className="label">{q || `Question ${idx + 1}`}</div>
                  <input value={answers[idx]} onChange={(e) => setAnswers((p) => p.map((v, i) => (i === idx ? e.target.value : v)))} placeholder="Answer" />
                </div>
              ))}
              <div className="row">
                <button className="btn primary" onClick={submitKba}>
                  Submit KBA
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    setPendingToken(null);
                    setQuestions(["", "", ""]);
                    setAnswers(["", "", ""]);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="card">
          <h2>Response</h2>
          <pre>{JSON.stringify(out, null, 2)}</pre>
          <p className="help" style={{ marginTop: 10 }}>
            If you see <code>ENROLLMENT_REQUIRED</code>, go to Register and submit 10 samples first.
          </p>
        </div>
      </div>
    </div>
  );
}

