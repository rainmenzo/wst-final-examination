import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import "./TeacherDashboard.css";

const EXAM_ID = 1;
const RUBRIC = [
  { label: "Defines adjustFanSpeed()", points: 5 },
  { label: "Retrieves roomTemp from the form", points: 5 },
  { label: "Converts the input to a numeric value", points: 5 },
  { label: "Uses comparison and logical operators", points: 5 },
  { label: "Correctly handles all temperature ranges and outputs", points: 10 },
];

const value = (row, ...keys) => {
  for (const key of keys) {
    if (row?.[key] !== undefined && row?.[key] !== null) return row[key];
  }
  return null;
};

const displayName = (row) =>
  value(row, "fullname", "student_name") ||
  [row?.firstname, row?.lastname].filter(Boolean).join(" ") ||
  value(row, "studentid", "student_id") ||
  "Unknown student";

const numeric = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export default function TeacherDashboard({ onBackToExam }) {
  const [loginEmail, setLoginEmail] = useState("");
  const [password, setPassword] = useState("");
  const [teacher, setTeacher] = useState(null);
  const [rows, setRows] = useState([]);
  const [section, setSection] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [codeScore, setCodeScore] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [savingGrade, setSavingGrade] = useState(false);
  const [showLogin, setShowLogin] = useState(true);

  const loadReport = useCallback(async (selectedSection = section) => {
    setLoading(true);
    setError("");
    const { data, error: reportError } = await supabase.rpc("get_teacher_report", {
      p_exam_id: EXAM_ID,
      p_section: selectedSection || null,
    });
    if (reportError) {
      setError(reportError.message);
      setRows([]);
    } else {
      setRows(Array.isArray(data) ? data : data ? [data] : []);
    }
    setLoading(false);
  }, [section]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active || !data.session?.user) return;
      const { data: profile } = await supabase
        .from("teacher_profiles")
        .select("user_id,instructor_id,fullname,email,department,is_active")
        .eq("user_id", data.session.user.id)
        .eq("is_active", true)
        .maybeSingle();
      if (!active) return;
      if (profile) {
        setTeacher(profile);
        setShowLogin(false);
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (teacher) loadReport(section);
  }, [teacher, section, loadReport]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { data, error: loginError } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password,
    });
    if (loginError) {
      setError(loginError.message);
      setLoading(false);
      return;
    }
    const { data: profile, error: profileError } = await supabase
      .from("teacher_profiles")
      .select("user_id,instructor_id,fullname,email,department,is_active")
      .eq("user_id", data.user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      setError("This account is not authorized as an active teacher. Check the teacher profile linked to this Supabase Auth account.");
      setLoading(false);
      return;
    }
    setTeacher(profile);
    setShowLogin(false);
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setTeacher(null);
    setRows([]);
    setSelected(null);
    setSubmission(null);
    setShowLogin(true);
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = rows.filter((r) => {
      const text = [
        displayName(r),
        value(r, "studentid", "student_id", "student_number"),
        value(r, "yearandsection", "section"),
      ].filter(Boolean).join(" ").toLowerCase();
      return !q || text.includes(q);
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === "score") return numeric(value(b, "score", "total_score")) - numeric(value(a, "score", "total_score"));
      if (sortBy === "section") return String(value(a, "yearandsection", "section") || "").localeCompare(String(value(b, "yearandsection", "section") || ""));
      return displayName(a).localeCompare(displayName(b));
    });
  }, [rows, search, sortBy]);

  const stats = useMemo(() => {
    const attempted = rows.filter((r) => value(r, "attempt_status", "status") === "submitted" || value(r, "submitted_at"));
    const scored = attempted.filter((r) => value(r, "score", "total_score") !== null);
    const scores = scored.map((r) => numeric(value(r, "score", "total_score")));
    const passed = scores.filter((s) => s >= 30).length;
    return {
      total: attempted.length,
      average: scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "—",
      highest: scores.length ? Math.max(...scores) : "—",
      lowest: scores.length ? Math.min(...scores) : "—",
      passRate: scores.length ? `${Math.round((passed / scores.length) * 100)}%` : "—",
      pending: rows.filter((r) => value(r, "grading_status") === "pending" || (value(r, "attempt_status") === "submitted" && value(r, "code_score") == null)).length,
    };
  }, [rows]);

  const openSubmission = async (row) => {
    const summaryId = value(row, "summary_id", "id");
    if (!summaryId) {
      setError("This report row does not contain a summary_id.");
      return;
    }
    setSelected(row);
    setSubmission(null);
    setFeedback("");
    setCodeScore(numeric(value(row, "code_score")));
    setError("");
    const { data, error: subError } = await supabase.rpc("get_exam_code_submission", {
      p_summary_id: summaryId,
    });
    if (subError) {
      setError(subError.message);
      return;
    }
    const item = Array.isArray(data) ? data[0] : data;
    setSubmission(item || null);
    setCodeScore(numeric(item?.code_score ?? value(row, "code_score")));
    setFeedback(item?.feedback || "");
  };

  const saveGrade = async () => {
    if (!selected) return;
    const score = Number(codeScore);
    if (!Number.isFinite(score) || score < 0 || score > 30) {
      setError("Code score must be between 0 and 30.");
      return;
    }
    setSavingGrade(true);
    setError("");
    const { error: gradeError } = await supabase.rpc("grade_exam_code", {
      p_summary_id: value(selected, "summary_id", "id"),
      p_code_score: score,
      p_feedback: feedback.trim() || null,
    });
    if (gradeError) {
      setError(gradeError.message);
    } else {
      await loadReport(section);
      const { data } = await supabase.rpc("get_exam_code_submission", {
        p_summary_id: value(selected, "summary_id", "id"),
      });
      setSubmission(Array.isArray(data) ? data[0] : data);
    }
    setSavingGrade(false);
  };

  const exportCsv = () => {
    const headers = ["Student ID", "Student Name", "Section", "MC Score", "Code Score", "Total Score", "Attempt Status"];
    const lines = filteredRows.map((r) => [
      value(r, "studentid", "student_id", "student_number") || "",
      displayName(r),
      value(r, "yearandsection", "section") || "",
      value(r, "mc_score") ?? "",
      value(r, "code_score") ?? "",
      value(r, "score", "total_score") ?? "",
      value(r, "attempt_status", "status") || "No attempt",
    ]);
    const csv = [headers, ...lines].map((line) => line.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "WST-examination-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (showLogin || !teacher) {
    return (
      <main className="td-shell td-login-shell">
        <form className="td-login-card" onSubmit={handleLogin}>
          <div className="td-brand-mark">WST</div>
          <p className="td-eyebrow">FACULTY PORTAL</p>
          <h1>Teacher Login</h1>
          <p className="td-muted">Sign in using your registered Supabase teacher account.</p>
          {error && <div className="td-alert">{error}</div>}
          <label>Email address</label>
          <input type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="faculty@omsu.edu.ph" required />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
          <button className="td-primary" disabled={loading}>{loading ? "Signing in..." : "Sign in"}</button>
          {onBackToExam && <button type="button" className="td-link-btn" onClick={onBackToExam}>Back to student examination</button>}
        </form>
      </main>
    );
  }

  return (
    <main className="td-shell">
      <header className="td-header">
        <div>
          <p className="td-eyebrow">WST FINAL EXAMINATION</p>
          <h1>Examination Analytics &amp; Records</h1>
          <p className="td-muted">Welcome, {teacher.fullname} · {teacher.department || "Faculty"}</p>
        </div>
        <div className="td-header-actions">
          {onBackToExam && <button className="td-secondary" onClick={onBackToExam}>Student view</button>}
          <button className="td-secondary" onClick={handleLogout}>Sign out</button>
        </div>
      </header>

      {error && <div className="td-alert">{error}</div>}

      <section className="td-stats">
        <article><span>Total Exam Takers</span><strong>{stats.total}</strong></article>
        <article><span>Average Total Score</span><strong>{stats.average}<small> / 60</small></strong></article>
        <article><span>Highest / Lowest</span><strong>{stats.highest} / {stats.lowest}</strong></article>
        <article><span>Passing Rate</span><strong>{stats.passRate}</strong></article>
        <article><span>Pending Code Reviews</span><strong>{stats.pending}</strong></article>
      </section>

      <section className="td-panel">
        <div className="td-toolbar">
          <div>
            <h2>Student Records</h2>
            <p className="td-muted">{filteredRows.length} records shown · Passing score: 30/60</p>
          </div>
          <button className="td-secondary" onClick={exportCsv}>Export CSV</button>
        </div>
        <div className="td-filters">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, student ID, or section..." />
          <select value={section} onChange={(e) => setSection(e.target.value)}>
            <option value="">All sections</option>
            {[...new Set(rows.map((r) => value(r, "yearandsection", "section")).filter(Boolean))].sort().map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="name">Sort: Student name</option>
            <option value="score">Sort: Highest score</option>
            <option value="section">Sort: Section</option>
          </select>
          <button className="td-secondary" onClick={() => loadReport(section)} disabled={loading}>{loading ? "Loading..." : "Refresh"}</button>
        </div>

        <div className="td-table-wrap">
          <table className="td-table">
            <thead><tr><th>Student</th><th>Student ID</th><th>Section</th><th>MC / 30</th><th>Code / 30</th><th>Total / 60</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {filteredRows.map((r, i) => {
                const status = value(r, "attempt_status", "status") || "not started";
                const summaryId = value(r, "summary_id", "id");
                const hasSubmission = Boolean(summaryId && (status === "submitted" || value(r, "submitted_at")));
                return <tr key={summaryId || value(r, "studentid", "student_id") || i}>
                  <td><strong>{displayName(r)}</strong><small>{value(r, "sex") || ""}</small></td>
                  <td>{value(r, "studentid", "student_id", "student_number") || "—"}</td>
                  <td>{value(r, "yearandsection", "section") || "—"}</td>
                  <td>{value(r, "mc_score") ?? "—"}</td>
                  <td>{value(r, "code_score") ?? "Pending"}</td>
                  <td><strong>{value(r, "score", "total_score") ?? "Pending"}</strong></td>
                  <td><span className={`td-status ${status === "submitted" ? "is-submitted" : ""}`}>{status}</span></td>
                  <td><button className="td-small-btn" disabled={!hasSubmission} onClick={() => openSubmission(r)}>Review code</button></td>
                </tr>;
              })}
              {!filteredRows.length && <tr><td colSpan="8" className="td-empty">{loading ? "Loading records..." : "No student records found."}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <div className="td-modal-backdrop" onClick={() => { setSelected(null); setSubmission(null); }}>
          <section className="td-review-modal" onClick={(e) => e.stopPropagation()}>
            <div className="td-modal-head">
              <div><p className="td-eyebrow">PHP CODE REVIEW</p><h2>{displayName(selected)}</h2><p className="td-muted">{value(selected, "studentid", "student_id")} · {value(selected, "yearandsection", "section")}</p></div>
              <button className="td-close" onClick={() => { setSelected(null); setSubmission(null); }}>×</button>
            </div>
            <div className="td-code-area">
              <div className="td-code-title">Submitted PHP source</div>
              <pre><code>{submission?.source_code || "No source code was returned for this submission."}</code></pre>
            </div>
            <div className="td-rubric">
              <h3>Grading rubric · 30 points</h3>
              {RUBRIC.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.points} pts</strong></div>)}
            </div>
            <div className="td-grade-controls">
              <label>Code challenge score (0–30)</label>
              <input type="number" min="0" max="30" step="1" value={codeScore} onChange={(e) => setCodeScore(e.target.value)} />
              <label>Teacher feedback</label>
              <textarea rows="3" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Write feedback for the student..." />
              <button className="td-primary" onClick={saveGrade} disabled={savingGrade}>{savingGrade ? "Saving grade..." : "Save grade & update final score"}</button>
              <p className="td-muted">The PHP code is reviewed manually; it is not executed by Supabase.</p>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
