"use client";
import { useState, useEffect, useRef } from "react";
import { uploadPdf, getDocuments, deleteDocument } from "../lib/api";

export default function UploadPage({ settings, sessionId }) {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);
  const hasGeminiKey = Boolean(settings?.geminiKey);

  useEffect(() => { fetchDocs(); }, []);

  const fetchDocs = async () => {
    try {
      const data = await getDocuments(sessionId);
      setDocuments(data.documents || []);
    } catch { /* ignore */ }
  };

  const handleUpload = async (file) => {
    if (!file || !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are supported");
      return;
    }
    if (!hasGeminiKey) {
      setError("Add your Gemini API key in Settings to upload");
      return;
    }
    setUploading(true);
    setError("");
    setUploadResult(null);
    try {
      const result = await uploadPdf(file, {
        geminiKey: settings?.geminiKey,
        embedModel: settings?.embedModel,
        sessionId,
      });
      setUploadResult(result);
      fetchDocs();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId) => {
    try {
      await deleteDocument(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) {
      setError(err.message);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  return (
    <>
      <div className="page-header">
        <h2>📄 Document Management</h2>
        <p>Upload PDF documents for RAG grounding</p>
      </div>
      <div className="upload-page">
        {!hasGeminiKey && (
          <div className="inline-note">
            Add your Gemini API key in Settings to enable uploads.
          </div>
        )}
        <div
          className={`upload-zone ${dragOver ? "dragover" : ""}`}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <div className="upload-icon">📤</div>
          <h3>Upload PDF Documents</h3>
          <p>Drag & drop or click to select. Max 20MB per file.</p>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf"
            style={{ display: "none" }}
            onChange={(e) => e.target.files[0] && handleUpload(e.target.files[0])}
          />
        </div>

        {error && (
          <div className="upload-progress" style={{ borderColor: "var(--danger)" }}>
            <span style={{ color: "var(--danger)" }}>❌ {error}</span>
          </div>
        )}

        {uploading && (
          <div className="upload-progress">
            <span>⏳ Processing document...</span>
            <div className="progress-bar">
              <div className="progress-bar-fill" style={{ width: "60%", animation: "pulse 1.5s infinite" }} />
            </div>
          </div>
        )}

        {uploadResult && (
          <div className="upload-progress" style={{ borderColor: "var(--success)" }}>
            <span style={{ color: "var(--success)" }}>
              ✅ {uploadResult.filename} — {uploadResult.chunks_created} chunks indexed
            </span>
          </div>
        )}

        <h3 style={{ marginBottom: 16, fontSize: 16 }}>
          Indexed Documents ({documents.length})
        </h3>
        {documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📚</div>
            <h3>No documents yet</h3>
            <p>Upload PDF files to get started with AI-powered Q&A</p>
          </div>
        ) : (
          <div className="doc-list">
            {documents.map((doc) => (
              <div key={doc.id} className="doc-card">
                <div className="doc-info">
                  <div className="doc-icon">📕</div>
                  <div className="doc-meta">
                    <h4>{doc.filename}</h4>
                    <p>{doc.chunks} chunks · {doc.status || "ready"}</p>
                  </div>
                </div>
                <button className="doc-delete" onClick={() => handleDelete(doc.id)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

