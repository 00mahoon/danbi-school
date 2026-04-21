import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../components/Toast";
import { sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const ROLE_OPTIONS = [
  { id: "admin", label: "관리자", icon: "👨‍💼" },
  { id: "teacher", label: "교사", icon: "👩‍🏫" },
  { id: "student", label: "학생", icon: "📚" },
];

export default function LoginPage() {
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("student");
  const [email, setEmail] = useState(localStorage.getItem("savedEmail") || "");
  const [password, setPassword] = useState("");
  const [rememberEmail, setRememberEmail] = useState(!!localStorage.getItem("savedEmail"));
  const [displayName, setDisplayName] = useState("");
  const [extra, setExtra] = useState({ subject: "", grade: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingMsg, setPendingMsg] = useState(false);
  const [registerDone, setRegisterDone] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);

  const { login, register, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        const cred = await login(email, password);
        const snap = await getDoc(doc(db, "users", cred.user.uid));
        const profile = snap.data();
        if (profile?.status === "pending") {
          await logout();
          setPendingMsg(true);
          setLoading(false);
          return;
        }
        if (profile?.status === "rejected") {
          await logout();
          setError("가입이 거절되었습니다. 관리자에게 문의하세요.");
          setLoading(false);
          return;
        }
        // 아이디 기억하기
        if (rememberEmail) {
          localStorage.setItem("savedEmail", email);
        } else {
          localStorage.removeItem("savedEmail");
        }
        toast("로그인되었습니다!", "success");
        navigate("/dashboard");
      } else {
        await register(email, password, role, displayName, {
          subject: extra.subject || "",
          grade: extra.grade || "",
        });
        setRegisterDone(true);
      }
    } catch (err) {
      const msgs = {
        "auth/user-not-found": "등록되지 않은 이메일입니다.",
        "auth/wrong-password": "비밀번호가 틀렸습니다.",
        "auth/email-already-in-use": "이미 사용 중인 이메일입니다.",
        "auth/weak-password": "비밀번호는 6자 이상이어야 합니다.",
        "auth/invalid-email": "올바른 이메일 형식이 아닙니다.",
        "auth/invalid-credential": "이메일 또는 비밀번호가 올바르지 않습니다.",
      };
      setError(msgs[err.code] || "오류가 발생했습니다. 다시 시도해주세요.");
    }
    setLoading(false);
  }

  async function handleGoogleLogin() {
    setError("");
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const user = cred.user;
      const snap = await getDoc(doc(db, "users", user.uid));

      if (!snap.exists()) {
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || "",
          role: "student",
          status: "pending",
          createdAt: new Date(),
          subject: "",
          grade: "",
        });
        await logout();
        setRegisterDone(true);
        setLoading(false);
        return;
      }

      const profile = snap.data();
      if (profile?.status === "pending") {
        await logout();
        setPendingMsg(true);
        setLoading(false);
        return;
      }
      if (profile?.status === "rejected") {
        await logout();
        setError("가입이 거절되었습니다. 관리자에게 문의하세요.");
        setLoading(false);
        return;
      }
      toast("로그인되었습니다!", "success");
      navigate("/dashboard");
    } catch (err) {
      setError("구글 로그인에 실패했습니다. 다시 시도해주세요.");
    }
    setLoading(false);
  }

  async function handlePasswordReset(e) {
    e.preventDefault();
    if (!resetEmail.trim()) {
      toast("이메일을 입력해주세요.", "error");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      setResetSent(true);
    } catch (err) {
      const msgs = {
        "auth/user-not-found": "등록되지 않은 이메일입니다.",
        "auth/invalid-email": "올바른 이메일 형식이 아닙니다.",
      };
      toast(msgs[err.code] || "오류가 발생했습니다.", "error");
    }
  }

  // 가입 신청 완료 화면
  if (registerDone) {
    return (
      <div className="login-page">
        <div className="login-box" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>가입 신청 완료!</h2>
          <p style={{ color: "var(--text-muted)", fontSize: 14, lineHeight: 1.8 }}>
            관리자 승인 후 로그인이 가능합니다.<br />
            승인까지 잠시 기다려 주세요.
          </p>
          <button
            className="btn btn-primary"
            style={{ marginTop: 24 }}
            onClick={() => { setRegisterDone(false); setMode("login"); setEmail(""); setPassword(""); }}
          >
            로그인 화면으로
          </button>
        </div>
      </div>
    );
  }

  // 승인 대기 중 화면
  if (pendingMsg) {
    return (
      <div className="login-page">
        <div className="login-box" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>승인 대기 중</h2>
          <p style={{ color: "var(--text-muted)", fontSize: 14, lineHeight: 1.8 }}>
            관리자가 아직 승인하지 않았습니다.<br />
            승인 후 다시 로그인해 주세요.
          </p>
          <button
            className="btn btn-primary"
            style={{ marginTop: 24 }}
            onClick={() => setPendingMsg(false)}
          >
            돌아가기
          </button>
        </div>
      </div>
    );
  }

  // 비밀번호 재설정 화면
  if (showReset) {
    return (
      <div className="login-page">
        <div className="login-box">
          <div className="login-logo">
            <h1>단비학교</h1>
            <p>비밀번호 재설정</p>
          </div>
          {resetSent ? (
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>📧</div>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>이메일을 확인하세요!</h2>
              <p style={{ color: "var(--text-muted)", fontSize: 14, lineHeight: 1.8 }}>
                {resetEmail} 로<br />비밀번호 재설정 링크를 보냈어요.<br />
                이메일을 확인해주세요.
              </p>
              <button
                className="btn btn-primary"
                style={{ marginTop: 24, width: "100%", justifyContent: "center" }}
                onClick={() => { setShowReset(false); setResetSent(false); setResetEmail(""); }}
              >
                로그인으로 돌아가기
              </button>
            </div>
          ) : (
            <form onSubmit={handlePasswordReset}>
              <div className="alert alert-info">
                가입한 이메일 주소를 입력하면 비밀번호 재설정 링크를 보내드려요.
              </div>
              <div className="form-group">
                <label className="form-label">이메일</label>
                <input
                  type="email"
                  className="form-input"
                  value={resetEmail}
                  onChange={e => setResetEmail(e.target.value)}
                  placeholder="example@danbi.school"
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: "100%", justifyContent: "center", marginBottom: 12 }}
              >
                📧 재설정 이메일 보내기
              </button>
              <button
                type="button"
                className="btn"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => { setShowReset(false); setResetEmail(""); }}
              >
                돌아가기
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-box">
        <div className="login-logo">
          <h1>단비학교</h1>
          <p>통합 관리 시스템</p>
        </div>

        <div className="tabs" style={{ marginBottom: 20 }}>
          <button
            className={`tab-btn ${mode === "login" ? "active" : ""}`}
            onClick={() => { setMode("login"); setError(""); }}
          >로그인</button>
          <button
            className={`tab-btn ${mode === "register" ? "active" : ""}`}
            onClick={() => { setMode("register"); setError(""); }}
          >가입 신청</button>
        </div>

        {mode === "register" && (
          <>
            <div className="form-group">
              <label className="form-label">역할 선택</label>
              <div className="role-grid">
                {ROLE_OPTIONS.map(r => (
                  <button
                    key={r.id}
                    type="button"
                    className={`role-btn ${role === r.id ? "selected" : ""}`}
                    onClick={() => setRole(r.id)}
                  >
                    <span className="role-icon">{r.icon}</span>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">이름</label>
              <input
                className="form-input"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="홍길동"
                required
              />
            </div>
            {role === "teacher" && (
              <div className="form-group">
                <label className="form-label">담당 과목</label>
                <input
                  className="form-input"
                  value={extra.subject}
                  onChange={e => setExtra(p => ({ ...p, subject: e.target.value }))}
                  placeholder="수학, 국어, 영어..."
                />
              </div>
            )}
            {role === "student" && (
              <div className="form-group">
                <label className="form-label">학년/반</label>
                <input
                  className="form-input"
                  value={extra.grade}
                  onChange={e => setExtra(p => ({ ...p, grade: e.target.value }))}
                  placeholder="1학년 1반"
                />
              </div>
            )}
            <div className="alert alert-info" style={{ marginBottom: 16 }}>
              💡 가입 신청 후 관리자 승인이 필요합니다.
            </div>
          </>
        )}

        <form onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-group">
            <label className="form-label">이메일</label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="example@danbi.school"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">비밀번호</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="6자 이상"
              required
            />
          </div>

          {mode === "login" && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={rememberEmail}
                  onChange={e => setRememberEmail(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: "var(--primary)", cursor: "pointer" }}
                />
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>아이디 기억하기</span>
              </label>
              <button
                type="button"
                style={{ background: "none", border: "none", color: "var(--primary)", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}
                onClick={() => { setShowReset(true); setResetEmail(email); }}
              >
                비밀번호를 잊으셨나요?
              </button>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: "100%", justifyContent: "center" }}
            disabled={loading}
          >
            {loading ? "처리 중..." : mode === "login" ? "로그인" : "가입 신청"}
          </button>
        </form>

        {mode === "login" && (
          <>
            <div className="login-divider" style={{ marginTop: 20 }}>또는</div>
            <button
              className="btn btn-lg"
              style={{ width: "100%", justifyContent: "center", marginTop: 12, gap: 10 }}
              onClick={handleGoogleLogin}
              disabled={loading}
            >
              <img
                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                alt="Google"
                style={{ width: 20, height: 20 }}
              />
              Google로 로그인
            </button>
          </>
        )}

        <div className="login-divider" style={{ marginTop: 20 }}>학부모님</div>
        <p style={{ textAlign: "center", fontSize: 13, color: "var(--text-muted)", marginTop: 8 }}>
          학부모님은 로그인 없이{" "}
          <a href="/public-notices" style={{ color: "var(--primary)" }}>공지사항 바로 보기 →</a>
        </p>
      </div>
    </div>
  );
}