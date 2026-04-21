import React, { useState, useRef } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../contexts/AuthContext";
import { useNotices } from "../hooks/useFirestore";
import { useToast } from "../components/Toast";

function NoticeCard({ notice, isAdmin, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const dateStr = notice.createdAt?.toDate?.()?.toLocaleDateString("ko-KR") || "";

  return (
    <div className="notice-card">
      <div
        className="notice-card-header"
        style={{ cursor: "pointer" }}
        onClick={() => setExpanded(e => !e)}
      >
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div className="notice-card-title">{notice.title}</div>
            <div className="notice-card-meta">{dateStr}</div>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
            {notice.imageUrl && (
              <span className="badge badge-teacher" style={{ fontSize: 10 }}>이미지</span>
            )}
            <span style={{ fontSize: 18, color: "var(--text-muted)" }}>{expanded ? "▲" : "▼"}</span>
          </div>
        </div>
      </div>
      {expanded && (
        <>
          {notice.imageUrl && (
            <img src={notice.imageUrl} alt="공지 이미지" className="notice-img" />
          )}
          <div className="notice-card-body">{notice.content}</div>
          {isAdmin && (
            <div style={{ padding: "0 20px 16px", display: "flex", justifyContent: "flex-end" }}>
              <button
                className="btn btn-sm btn-danger"
                onClick={e => { e.stopPropagation(); onDelete(notice.id); }}
              >삭제</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function WriteTab({ onSubmit }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef();
  const toast = useToast();

  function handleFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = e => setPreview(e.target.result);
    reader.readAsDataURL(file);
  }

  async function handleSubmit() {
    if (!title.trim()) { toast("제목을 입력해주세요.", "error"); return; }
    if (!content.trim()) { toast("내용을 입력해주세요.", "error"); return; }
    setSubmitting(true);
    try {
      await onSubmit({ title, content, imageFile });
      setTitle(""); setContent(""); setImageFile(null); setPreview(null);
      toast("공지사항이 등록되었습니다!", "success");
    } catch {
      toast("등록 실패. 다시 시도해주세요.", "error");
    }
    setSubmitting(false);
  }

  return (
    <div className="card">
      <div className="card-title" style={{ marginBottom: 20 }}>새 공지사항 작성</div>
      <div className="form-group">
        <label className="form-label">제목</label>
        <input
          className="form-input"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="공지사항 제목을 입력하세요"
        />
      </div>
      <div className="form-group">
        <label className="form-label">내용</label>
        <textarea
          className="form-textarea"
          rows={5}
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="학부모님께 전달할 내용을 입력하세요..."
        />
      </div>
      <div className="form-group">
        <label className="form-label">이미지 첨부 (선택)</label>
        <div
          className={`upload-area ${dragging ? "drag-over" : ""}`}
          onClick={() => fileRef.current.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
        >
          {imageFile ? (
            <span style={{ color: "var(--success)", fontWeight: 500 }}>✓ {imageFile.name}</span>
          ) : (
            <>
              <div style={{ fontSize: 28, marginBottom: 8 }}>📎</div>
              클릭하거나 이미지를 여기에 드래그하세요<br />
              <span style={{ fontSize: 12, color: "var(--text-hint)" }}>JPG, PNG, GIF 지원</span>
            </>
          )}
        </div>
        <input
          type="file"
          accept="image/*"
          ref={fileRef}
          style={{ display: "none" }}
          onChange={e => handleFile(e.target.files[0])}
        />
        {preview && (
          <div style={{ marginTop: 10, position: "relative" }}>
            <img src={preview} alt="미리보기" className="upload-preview" />
            <button
              className="btn btn-sm btn-danger"
              style={{ position: "absolute", top: 8, right: 8 }}
              onClick={e => { e.stopPropagation(); setImageFile(null); setPreview(null); }}
            >제거</button>
          </div>
        )}
      </div>
      <button className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={submitting}>
        {submitting ? "등록 중..." : "📢 공지사항 등록"}
      </button>
    </div>
  );
}

export default function NoticesPage() {
  const { userProfile } = useAuth();
  const { notices, loading, addNotice, deleteNotice } = useNotices();
  const [tab, setTab] = useState("list");
  const isAdmin = userProfile?.role === "admin";
  const toast = useToast();

  async function handleDelete(id) {
    if (!window.confirm("이 공지사항을 삭제하시겠습니까?")) return;
    await deleteNotice(id);
    toast("삭제되었습니다.");
  }

  return (
    <Layout title="공지사항">
      {isAdmin && (
        <div className="tabs">
          <button className={`tab-btn ${tab === "list" ? "active" : ""}`} onClick={() => setTab("list")}>목록</button>
          <button className={`tab-btn ${tab === "write" ? "active" : ""}`} onClick={() => setTab("write")}>새 공지 작성</button>
        </div>
      )}
      {tab === "write" && isAdmin ? (
        <WriteTab onSubmit={addNotice} />
      ) : loading ? (
        <div className="spinner" />
      ) : notices.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📢</div>
          등록된 공지사항이 없습니다.
        </div>
      ) : (
        notices.map(n => (
          <NoticeCard key={n.id} notice={n} isAdmin={isAdmin} onDelete={handleDelete} />
        ))
      )}
    </Layout>
  );
}

export function PublicNoticesPage() {
  const { notices, loading } = useNotices();
  const [expanded, setExpanded] = useState(null);

  return (
    <div style={{ maxWidth: 700, margin: "0 auto", padding: "24px 16px" }}>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: "var(--primary)" }}>단비학교</h1>
        <p style={{ color: "var(--text-muted)", fontSize: 14, marginTop: 6 }}>학부모 공지사항</p>
      </div>
      {loading ? <div className="spinner" /> : notices.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📢</div>
          공지사항이 없습니다.
        </div>
      ) : notices.map(n => (
        <div className="notice-card" key={n.id}>
          <div
            className="notice-card-header"
            style={{ cursor: "pointer" }}
            onClick={() => setExpanded(e => e === n.id ? null : n.id)}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div className="notice-card-title">{n.title}</div>
                <div className="notice-card-meta">
                  {n.createdAt?.toDate?.()?.toLocaleDateString("ko-KR") || ""}
                </div>
              </div>
              <span style={{ color: "var(--text-muted)", fontSize: 18, flexShrink: 0 }}>
                {expanded === n.id ? "▲" : "▼"}
              </span>
            </div>
          </div>
          {expanded === n.id && (
            <>
              {n.imageUrl && <img src={n.imageUrl} alt="공지 이미지" className="notice-img" />}
              <div className="notice-card-body">{n.content}</div>
            </>
          )}
        </div>
      ))}
      <p style={{ textAlign: "center", marginTop: 24, fontSize: 12, color: "var(--text-hint)" }}>
        <a href="/login" style={{ color: "var(--primary)" }}>교직원 로그인 →</a>
      </p>
    </div>
  );
}