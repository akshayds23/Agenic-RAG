"use client";
import { useState, useEffect } from "react";
import { getDashboardStats, getQueryLogs } from "../lib/api";

export default function MonitorPage() {
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [s, l] = await Promise.all([getDashboardStats(), getQueryLogs(30)]);
      setStats(s);
      setLogs(l.logs || []);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    const i = setInterval(fetchData, 10000);
    return () => clearInterval(i);
  }, []);

  const maxTime = stats?.recent_response_times?.length
    ? Math.max(...stats.recent_response_times.map((r) => r.response_time_ms || 0), 1)
    : 1;

  const formatTs = (ts) => {
    try { return new Date(ts).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); }
    catch { return ts; }
  };

  return (
    <>
      <div className="page-header">
        <h2>📊 System Monitor</h2>
        <p>Real-time performance metrics and query logs</p>
      </div>
      <div className="monitor-page">
        {loading ? (
          <div className="empty-state"><div className="spinner" /><p style={{ marginTop: 16 }}>Loading metrics...</p></div>
        ) : !stats ? (
          <div className="empty-state">
            <div className="empty-icon">📡</div>
            <h3>Metrics unavailable</h3>
            <p>Make a few chat requests to populate stats.</p>
          </div>
        ) : (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Total Queries</div>
                <div className="stat-value accent">{stats.total_queries}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Avg Response Time</div>
                <div className="stat-value success">{stats.avg_response_time_ms.toFixed(0)}ms</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Error Rate</div>
                <div className={`stat-value ${stats.error_rate > 5 ? "danger" : "success"}`}>{stats.error_rate}%</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Active Sessions</div>
                <div className="stat-value accent">{stats.unique_sessions}</div>
              </div>
            </div>

            <div className="monitor-section">
              <h3>⚡ Response Times (Recent)</h3>
              <div className="chart-container">
                {(stats.recent_response_times || []).reverse().map((r, i) => (
                  <div
                    key={i}
                    className="chart-bar"
                    style={{ height: `${Math.max((r.response_time_ms / maxTime) * 160, 4)}px` }}
                    title={`${r.response_time_ms}ms`}
                  />
                ))}
                {(!stats.recent_response_times || stats.recent_response_times.length === 0) && (
                  <div style={{ flex: 1, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>No data yet</div>
                )}
              </div>
            </div>

            <div className="monitor-section">
              <h3>📋 Recent Query Logs</h3>
              {logs.length === 0 ? (
                <div style={{ padding: 32, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>No queries logged yet</div>
              ) : (
                <table className="log-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Query</th>
                      <th>Mode</th>
                      <th>Time (ms)</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log) => (
                      <tr key={log.id}>
                        <td>{formatTs(log.timestamp)}</td>
                        <td style={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {log.query}
                        </td>
                        <td>{log.mode || "chat"}</td>
                        <td>{log.response_time_ms || "—"}</td>
                        <td>
                          <span className={`status-badge ${log.status}`}>{log.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}

