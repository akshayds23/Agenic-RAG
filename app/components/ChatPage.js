"use client";
import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { sendChat } from "../lib/api";

export default function ChatPage({ sessionId, onEngagementUpdate, settings }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [useRag, setUseRag] = useState(true);
  const messagesEndRef = useRef(null);
  const hasKey = Boolean(settings?.groqKey);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading || !hasKey) return;

    const userMsg = { role: "human", content: text, timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const res = await sendChat({
        message: text,
        sessionId,
        history,
        groqKey: settings?.groqKey,
        groqModel: settings?.groqModel,
        geminiKey: settings?.geminiKey,
        embedModel: settings?.embedModel,
        useRag,
      });
      const aiMsg = {
        role: "ai",
        content: res.answer,
        timestamp: new Date().toISOString(),
        citations: res.citations || [],
        tools_used: res.tools_used || [],
        response_time_ms: res.response_time_ms,
        chunks_used: res.chunks_used,
      };
      setMessages((prev) => [...prev, aiMsg]);
      if (res.engagement) onEngagementUpdate(res.engagement);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "ai", content: `⚠️ Error: ${err.message}.`, timestamp: new Date().toISOString() },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (ts) => {
    try { return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
    catch { return ""; }
  };

  return (
    <div className="chat-page">
      <div className="page-header">
        <h2>💬 AI Chat Assistant</h2>
        <p>Chat with Groq and optionally ground answers in uploaded documents</p>
      </div>
      <div className="chat-container">
        {!hasKey && (
          <div className="inline-note">
            Add your Groq API key in Settings to start chatting.
          </div>
        )}
        {useRag && !settings?.geminiKey && (
          <div className="inline-note">
            RAG is on but Gemini key is missing. Add it in Settings or turn RAG off.
          </div>
        )}
        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">🎓</div>
              <h3>Welcome to AI Classroom</h3>
              <p>Open Settings to save your Groq and Gemini keys, then start a chat.</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.role}`}>
              <div className="message-avatar">{msg.role === "human" ? "👤" : "🤖"}</div>
              <div>
                <div className="message-content">
                  <ReactMarkdown
                    components={{
                      strong: ({node, ...props}) => <strong className="markdown-strong" {...props} />,
                      em: ({node, ...props}) => <em className="markdown-em" {...props} />,
                      ul: ({node, ...props}) => <ul className="markdown-ul" {...props} />,
                      ol: ({node, ...props}) => <ol className="markdown-ol" {...props} />,
                      li: ({node, ...props}) => <li className="markdown-li" {...props} />,
                      h1: ({node, ...props}) => <h1 className="markdown-h1" {...props} />,
                      h2: ({node, ...props}) => <h2 className="markdown-h2" {...props} />,
                      h3: ({node, ...props}) => <h3 className="markdown-h3" {...props} />,
                      h4: ({node, ...props}) => <h4 className="markdown-h4" {...props} />,
                      blockquote: ({node, ...props}) => <blockquote className="markdown-blockquote" {...props} />,
                      hr: ({node, ...props}) => <hr className="markdown-hr" {...props} />,
                      a: ({node, ...props}) => <a className="markdown-link" {...props} />,
                      table: ({node, ...props}) => <table className="markdown-table" {...props} />,
                      thead: ({node, ...props}) => <thead className="markdown-thead" {...props} />,
                      tbody: ({node, ...props}) => <tbody className="markdown-tbody" {...props} />,
                      tr: ({node, ...props}) => <tr className="markdown-tr" {...props} />,
                      th: ({node, ...props}) => <th className="markdown-th" {...props} />,
                      td: ({node, ...props}) => <td className="markdown-td" {...props} />,
                      pre: ({node, children, ...props}) => (
                        <pre className="markdown-code-block" {...props}>{children}</pre>
                      ),
                      code: ({node, inline, className, children, ...props}) => {
                        if (inline) {
                          return <code className="markdown-inline-code" {...props}>{children}</code>;
                        }
                        return (
                          <code className={className} {...props}>{children}</code>
                        );
                      },
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                  {msg.citations && msg.citations.length > 0 && (
                    <details className="citations">
                      <summary>📎 {msg.citations.length} source{msg.citations.length > 1 ? "s" : ""}</summary>
                      {msg.citations.map((c, j) => (
                        <div key={j} className="citation-item">
                          📄 {c.source}, Page {c.page}
                          <span className="score">{(c.relevance_score * 100).toFixed(0)}%</span>
                        </div>
                      ))}
                    </details>
                  )}
                  {msg.tools_used && msg.tools_used.length > 0 && (
                    <div className="tools-used">
                      <h4>🔧 Tools Used</h4>
                      {msg.tools_used.map((t, j) => (
                        <div key={j} className="tool-item">
                          <strong>{t.tool}</strong>: {t.output.substring(0, 200)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="message-meta">
                  <span>{formatTime(msg.timestamp)}</span>
                  {msg.response_time_ms && <span>⚡ {msg.response_time_ms}ms</span>}
                  {msg.chunks_used > 0 && <span>📚 {msg.chunks_used} chunks</span>}
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="message ai">
              <div className="message-avatar">🤖</div>
              <div className="message-content">
                <div className="typing-indicator">
                  <span></span><span></span><span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <div className="chat-input-area">
          <div className="chat-input-wrapper">
            <textarea
              className="chat-input"
              placeholder="Ask a question about your course materials..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={loading}
            />
            <div className="chat-controls">
              <button
                className={`mode-toggle ${useRag ? "active" : ""}`}
                onClick={() => setUseRag(!useRag)}
                title="Ground answers with uploaded documents"
              >
                📚 {useRag ? "RAG ON" : "RAG OFF"}
              </button>
              <button className="send-btn" onClick={handleSend} disabled={loading || !input.trim() || !hasKey}>
                {loading ? <div className="spinner" /> : "➤"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

