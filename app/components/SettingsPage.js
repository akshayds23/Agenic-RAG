"use client";
import { useEffect, useState } from "react";

const DEFAULT_SETTINGS = {
  groqKey: "",
  groqModel: "openai/gpt-oss-20b",
  geminiKey: "",
  embedModel: "gemini-embedding-2",
};

export default function SettingsPage({ settings, onChange }) {
  const [local, setLocal] = useState(settings || DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setLocal(settings || DEFAULT_SETTINGS);
  }, [settings]);

  const handleChange = (field, value) => {
    const next = { ...local, [field]: value };
    setLocal(next);
    onChange(next);
    setSaved(false);
  };

  const handleSave = () => {
    try {
      localStorage.setItem("ai_settings", JSON.stringify(local));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h2>⚙️ Settings</h2>
        <p>Store your Groq and Gemini keys locally in this browser.</p>
      </div>
      <div className="settings-page">
        <div className="settings-card">
          <label className="field-label" htmlFor="groqModel">Groq Model</label>
          <input
            id="groqModel"
            className="field-input"
            value={local.groqModel}
            onChange={(e) => handleChange("groqModel", e.target.value)}
            placeholder="openai/gpt-oss-20b"
          />

          <label className="field-label" htmlFor="groqKey">Groq API Key</label>
          <input
            id="groqKey"
            className="field-input"
            value={local.groqKey}
            onChange={(e) => handleChange("groqKey", e.target.value)}
            placeholder="gsk_..."
            type="password"
            autoComplete="off"
          />

          <label className="field-label" htmlFor="embedModel">Gemini Embedding Model</label>
          <input
            id="embedModel"
            className="field-input"
            value={local.embedModel}
            onChange={(e) => handleChange("embedModel", e.target.value)}
            placeholder="gemini-embedding-2"
          />

          <label className="field-label" htmlFor="geminiKey">Gemini API Key</label>
          <input
            id="geminiKey"
            className="field-input"
            value={local.geminiKey}
            onChange={(e) => handleChange("geminiKey", e.target.value)}
            placeholder="AIza..."
            type="password"
            autoComplete="off"
          />

          <div className="settings-actions">
            <button className="primary-btn" onClick={handleSave}>Save</button>
            {saved && <span className="settings-saved">Saved locally</span>}
          </div>
        </div>

        <div className="settings-note">
          <h3>Security note</h3>
          <p>
            Keys are stored in your browser and sent only to the Vercel API routes. Do not use
            shared machines or public demos with real keys.
          </p>
          <p style={{ marginTop: 8 }}>
            Storage and vector search require Vercel environment variables: BLOB_READ_WRITE_TOKEN,
            UPSTASH_VECTOR_REST_URL, and UPSTASH_VECTOR_REST_TOKEN.
          </p>
        </div>
      </div>
    </>
  );
}

