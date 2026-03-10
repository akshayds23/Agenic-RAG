"use client";
import { useState, useEffect } from "react";
import ChatPage from "./components/ChatPage";
import UploadPage from "./components/UploadPage";
import MonitorPage from "./components/MonitorPage";
import SettingsPage from "./components/SettingsPage";

function generateSessionId() {
  return "session_" + Math.random().toString(36).substring(2, 10) + "_" + Date.now();
}

export default function Home() {
  const [activePage, setActivePage] = useState("chat");
  const [sessionId, setSessionId] = useState("");
  const [engagement, setEngagement] = useState(null);
  const [settings, setSettings] = useState({
    groqKey: "",
    groqModel: "openai/gpt-oss-20b",
    geminiKey: "",
    embedModel: "gemini-embedding-2",
  });

  useEffect(() => {
    setSessionId(generateSessionId());
    try {
      const saved = JSON.parse(localStorage.getItem("ai_settings") || "null");
      if (saved && typeof saved === "object") setSettings((prev) => ({ ...prev, ...saved }));
    } catch {
      // Ignore invalid settings
    }
  }, []);

  const pages = [
    { id: "chat", label: "Chat", icon: "💬" },
    { id: "upload", label: "Documents", icon: "📄" },
    { id: "monitor", label: "Monitor", icon: "📊" },
    { id: "settings", label: "Settings", icon: "⚙️" },
  ];

  const engLevel = engagement?.engagement_level || "Moderate";
  const engScore = engagement?.engagement_score || 0;
  const engClass = engScore >= 0.7 ? "high" : engScore >= 0.3 ? "medium" : "low";
  const engColor = engScore >= 0.7 ? "#10b981" : engScore >= 0.3 ? "#f59e0b" : "#ef4444";

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">🎓</div>
          <div>
            <h1>AI Classroom</h1>
            <span>Intelligent Assistant</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {pages.map((p) => (
            <button
              key={p.id}
              className={`nav-link ${activePage === p.id ? "active" : ""}`}
              onClick={() => setActivePage(p.id)}
            >
              <span className="nav-icon">{p.icon}</span>
              {p.label}
            </button>
          ))}
        </nav>
        {engagement && (
          <div className="engagement-badge">
            <h3>Student Engagement</h3>
            <div className="engagement-bar">
              <div
                className="engagement-bar-fill"
                style={{ width: `${engScore * 100}%`, background: engColor }}
              />
            </div>
            <div className={`engagement-label ${engClass}`}>
              {engLevel} ({(engScore * 100).toFixed(0)}%)
            </div>
            {engagement.total_queries > 0 && (
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>
                {engagement.total_queries} queries · {engagement.queries_per_minute.toFixed(1)}/min
              </p>
            )}
          </div>
        )}
      </aside>
      <main className="main-content">
        {activePage === "chat" && (
          <ChatPage
            sessionId={sessionId}
            onEngagementUpdate={setEngagement}
            settings={settings}
          />
        )}
        {activePage === "upload" && <UploadPage settings={settings} sessionId={sessionId} />}
        {activePage === "monitor" && <MonitorPage />}
        {activePage === "settings" && (
          <SettingsPage
            settings={settings}
            onChange={setSettings}
          />
        )}
      </main>
    </div>
  );
}

