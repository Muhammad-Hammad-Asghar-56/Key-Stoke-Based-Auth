import React, { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import Register from "./pages/Register.jsx";
import Login from "./pages/Login.jsx";

const THEME_KEY = "ks.theme";

function useTheme() {
  const getInitial = () => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia?.("(prefers-color-scheme: light)")?.matches ? "light" : "dark";
  };
  const [theme, setTheme] = useState(getInitial);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  return { theme, toggle: () => setTheme((t) => (t === "dark" ? "light" : "dark")) };
}

export default function App() {
  const { theme, toggle } = useTheme();

  useEffect(() => {
    document.title = "Keystroke Auth";
  }, []);

  return (
    <div>
      <div className="wrap" style={{ paddingBottom: 10 }}>
        <div className="topbar">
          <div className="brand">
            <h1 style={{ margin: 0 }}>
              <Link to="/" style={{ textDecoration: "none" }}>
                Keystroke Auth
              </Link>
            </h1>
            <p>Register (10 samples) → Login (keystroke + KBA fallback)</p>
          </div>
          <div className="row">
            <nav className="row" style={{ gap: 8 }}>
              <NavLink className="btn ghost" to="/register">
                Register
              </NavLink>
              <NavLink className="btn ghost" to="/login">
                Login
              </NavLink>
            </nav>
            <button className="btn" onClick={toggle}>
              Theme: {theme === "dark" ? "Dark" : "Light"}
            </button>
          </div>
        </div>
      </div>

      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}

