import { useState, useEffect, useCallback } from "react";
import axios from "axios";

const API = "https://deadlinedesk-1.onrender.com/api";
const token = () => localStorage.getItem("token");
const authHeaders = () => ({ headers: { Authorization: `Bearer ${token()}` } });

const daysLeft = (dueDate) => {
  const due = new Date(dueDate);
  due.setHours(23, 59, 59, 999);
  return Math.ceil((due - new Date()) / (1000 * 60 * 60 * 24));
};

function timeLeftLabel(dueDate) {
  const due = new Date(dueDate);
  due.setHours(23, 59, 59, 999);
  const diff = due - new Date();
  if (diff <= 0) return "Overdue";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

function formatDate(d) {
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  });
}

function StatusPill({ dueDate, submitted }) {
  if (submitted) return <span style={pill("#16a34a", "#dcfce7")}>✓ Submitted</span>;
  const due = new Date(dueDate);
  due.setHours(23, 59, 59, 999);
  const diff = due - new Date();
  if (diff <= 0) return <span style={pill("#dc2626", "#fee2e2")}>Overdue</span>;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const label = timeLeftLabel(dueDate);
  if (days <= 2) return <span style={pill("#d97706", "#fef3c7")}>⚠ {label}</span>;
  return <span style={pill("#2563eb", "#dbeafe")}>{label}</span>;
}

function pill(color, bg) {
  return {
    background: bg, color, border: `1px solid ${color}22`,
    borderRadius: "999px", padding: "2px 12px",
    fontSize: "12px", fontWeight: 700, letterSpacing: "0.02em",
    whiteSpace: "nowrap"
  };
}

const S = {
  root: { minHeight: "100vh", background: "#0f1117", color: "#e8eaf0", fontFamily: "'DM Sans', 'Segoe UI', sans-serif" },
  topbar: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 32px", height: 60, background: "#16181f", borderBottom: "1px solid #2a2d38", position: "sticky", top: 0, zIndex: 100 },
  logo: { fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, fontWeight: 400, color: "#f0c96c", letterSpacing: "-0.02em" },
  userBadge: { display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "#9ca3af" },
  roleBadge: (role) => ({ background: role === "teacher" ? "#7c3aed22" : "#0ea5e922", color: role === "teacher" ? "#a78bfa" : "#38bdf8", border: `1px solid ${role === "teacher" ? "#7c3aed44" : "#0ea5e944"}`, borderRadius: 999, padding: "2px 10px", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }),
  logoutBtn: { background: "none", border: "1px solid #374151", color: "#9ca3af", borderRadius: 6, padding: "4px 12px", fontSize: 12, cursor: "pointer" },
  main: { maxWidth: 800, margin: "0 auto", padding: "32px 16px" },
  sectionTitle: { fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 26, fontWeight: 400, color: "#f0c96c", marginBottom: 4, letterSpacing: "-0.03em" },
  sectionSub: { fontSize: 13, color: "#6b7280", marginBottom: 28 },
  card: { background: "#16181f", border: "1px solid #2a2d38", borderRadius: 12, padding: "20px 24px", marginBottom: 12 },
  deadlineTitle: { fontSize: 16, fontWeight: 600, color: "#e8eaf0", marginBottom: 4 },
  meta: { fontSize: 12, color: "#6b7280", display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 8 },
  desc: { fontSize: 13, color: "#9ca3af", marginBottom: 10 },
  btnPrimary: { background: "#f0c96c", color: "#0f1117", border: "none", borderRadius: 8, padding: "8px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer" },
  btnSecondary: { background: "none", color: "#9ca3af", border: "1px solid #374151", borderRadius: 8, padding: "8px 18px", fontSize: 13, cursor: "pointer" },
  input: { width: "100%", background: "#0f1117", border: "1px solid #2a2d38", borderRadius: 8, color: "#e8eaf0", padding: "10px 14px", fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: 12, fontFamily: "inherit" },
  label: { display: "block", fontSize: 12, color: "#6b7280", marginBottom: 4, fontWeight: 500, letterSpacing: "0.04em", textTransform: "uppercase" },
  formCard: { background: "#16181f", border: "1px solid #2a2d38", borderRadius: 12, padding: "24px", marginBottom: 24 },
  row: { display: "flex", gap: 12 },
  divider: { border: "none", borderTop: "1px solid #2a2d38", margin: "28px 0" },
  submissionsTable: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: { textAlign: "left", padding: "8px 12px", color: "#6b7280", fontWeight: 600, borderBottom: "1px solid #2a2d38", textTransform: "uppercase", fontSize: 11, letterSpacing: "0.06em" },
  td: { padding: "10px 12px", borderBottom: "1px solid #1e2028", color: "#d1d5db" },
  emptyState: { textAlign: "center", color: "#6b7280", padding: "48px 0", fontSize: 14 },
  toast: { position: "fixed", bottom: 24, right: 24, background: "#16a34a", color: "#fff", borderRadius: 10, padding: "12px 20px", fontSize: 14, fontWeight: 600, zIndex: 9999, boxShadow: "0 8px 24px #00000044" },
  errorToast: { background: "#dc2626" },
  fileLink: { fontSize: 12, color: "#f0c96c", textDecoration: "none" },
  expandBtn: { background: "none", border: "none", color: "#6b7280", fontSize: 12, cursor: "pointer", padding: "0", marginTop: 6, textDecoration: "underline" },
  progressBar: (pct) => ({ height: 4, borderRadius: 99, marginTop: 8, background: `linear-gradient(to right, #f0c96c ${pct}%, #2a2d38 ${pct}%)` }),
  progressLabel: { fontSize: 11, color: "#6b7280", marginTop: 4 },
  sectionTag: { display: "inline-block", background: "#7c3aed22", color: "#a78bfa", border: "1px solid #7c3aed44", borderRadius: 6, padding: "2px 8px", fontSize: 11, marginRight: 4, marginBottom: 4 },
};

function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("student");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [studentDept, setStudentDept] = useState("");
  const [studentSection, setStudentSection] = useState("");
  const [teacherSections, setTeacherSections] = useState([]);
  const [newDept, setNewDept] = useState("");
  const [newSec, setNewSec] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  function addTeacherSection() {
    if (!newDept.trim() || !newSec.trim()) return;
    const already = teacherSections.some(s => s.department === newDept.trim() && s.section === newSec.trim());
    if (already) return;
    setTeacherSections(prev => [...prev, { department: newDept.trim(), section: newSec.trim() }]);
    setNewDept(""); setNewSec("");
  }

  function removeTeacherSection(i) {
    setTeacherSections(prev => prev.filter((_, idx) => idx !== i));
  }

  async function submit() {
    setErr(""); setLoading(true);
    try {
      let payload;
      if (mode === "register") {
        if (role === "student") {
          if (!studentDept.trim() || !studentSection.trim()) {
            setErr("Department and section are required"); setLoading(false); return;
          }
          payload = { ...form, role, department: studentDept.trim(), section: studentSection.trim() };
        } else {
          if (teacherSections.length === 0) {
            setErr("Add at least one section you teach"); setLoading(false); return;
          }
          payload = { ...form, role, sections: teacherSections };
        }
        const { data } = await axios.post(`${API}/auth/register`, payload);
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        onLogin(data.user);
      } else {
        const { data } = await axios.post(`${API}/auth/login`, { email: form.email, password: form.password });
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        onLogin(data.user);
      }
    } catch (e) {
      setErr(e?.response?.data?.error || "Something went wrong");
    } finally { setLoading(false); }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0f1117", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600;700&display=swap');`}</style>
      <div style={{ width: "100%", maxWidth: 440 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 32, color: "#f0c96c", marginBottom: 6 }}>📋 DeadlineDesk</div>
          <div style={{ color: "#6b7280", fontSize: 14 }}>College deadline & form tracker</div>
        </div>
        <div style={S.formCard}>
          <div style={{ display: "flex", marginBottom: 20, background: "#0f1117", borderRadius: 8, padding: 4 }}>
            {["login", "register"].map(m => (
              <button key={m} onClick={() => setMode(m)} style={{ flex: 1, background: mode === m ? "#f0c96c" : "none", color: mode === m ? "#0f1117" : "#6b7280", border: "none", borderRadius: 6, padding: "8px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{m === "login" ? "Sign In" : "Register"}</button>
            ))}
          </div>

          {mode === "register" && (
            <>
              <label style={S.label}>Full Name</label>
              <input style={S.input} placeholder="Your full name" value={form.name} onChange={set("name")} />
              <label style={S.label}>Role</label>
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                {["student", "teacher"].map(r => (
                  <button key={r} onClick={() => setRole(r)} style={{ flex: 1, padding: "8px", borderRadius: 8, border: "1px solid", borderColor: role === r ? "#f0c96c" : "#2a2d38", background: role === r ? "#f0c96c22" : "none", color: role === r ? "#f0c96c" : "#6b7280", fontWeight: 700, fontSize: 13, cursor: "pointer", textTransform: "capitalize" }}>{r}</button>
                ))}
              </div>

              {role === "student" && (
                <>
                  <label style={S.label}>Department</label>
                  <input style={S.input} placeholder="e.g. Computer Science" value={studentDept} onChange={e => setStudentDept(e.target.value)} />
                  <label style={S.label}>Section</label>
                  <input style={S.input} placeholder="e.g. A or CSE-A" value={studentSection} onChange={e => setStudentSection(e.target.value)} />
                </>
              )}

              {role === "teacher" && (
                <>
                  <label style={S.label}>Sections You Teach</label>
                  <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                    <input style={{ ...S.input, marginBottom: 0, flex: 2 }} placeholder="Department e.g. CSE" value={newDept} onChange={e => setNewDept(e.target.value)} />
                    <input style={{ ...S.input, marginBottom: 0, flex: 1 }} placeholder="Section e.g. A" value={newSec} onChange={e => setNewSec(e.target.value)} onKeyDown={e => e.key === "Enter" && addTeacherSection()} />
                    <button style={{ ...S.btnPrimary, padding: "8px 14px", whiteSpace: "nowrap" }} onClick={addTeacherSection}>+ Add</button>
                  </div>
                  <div style={{ marginBottom: 12, minHeight: 28 }}>
                    {teacherSections.map((s, i) => (
                      <span key={i} style={{ ...S.sectionTag, cursor: "pointer" }} onClick={() => removeTeacherSection(i)}>
                        {s.department} - {s.section} ✕
                      </span>
                    ))}
                    {teacherSections.length === 0 && <div style={{ fontSize: 12, color: "#4b5563" }}>No sections added yet. Add at least one.</div>}
                  </div>
                </>
              )}
            </>
          )}

          <label style={S.label}>Email</label>
          <input style={S.input} type="email" placeholder="you@college.edu" value={form.email} onChange={set("email")} />
          <label style={S.label}>Password</label>
          <input style={S.input} type="password" placeholder="••••••••" value={form.password} onChange={set("password")} onKeyDown={e => e.key === "Enter" && submit()} />
          {err && <div style={{ color: "#f87171", fontSize: 13, marginBottom: 12, background: "#dc262611", borderRadius: 6, padding: "8px 12px" }}>{err}</div>}
          <button style={{ ...S.btnPrimary, width: "100%", padding: "11px", fontSize: 14 }} onClick={submit} disabled={loading}>
            {loading ? "Please wait…" : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </div>
      </div>
    </div>
  );
}

function TeacherDashboard({ user }) {
  const [deadlines, setDeadlines] = useState([]);
  const [form, setForm] = useState({ title: "", description: "", fileLink: "", dueDate: "" });
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [posting, setPosting] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [expandedNS, setExpandedNS] = useState(null);
  const [toast, setToast] = useState(null);

  const teacherSections = user.sections || [];

  const load = useCallback(async () => {
    const { data } = await axios.get(`${API}/deadlines`, authHeaders());
    setDeadlines(data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const showToast = (msg, isErr = false) => { setToast({ msg, isErr }); setTimeout(() => setToast(null), 3000); };

  function toggleTarget(dept, sec) {
    const key = `${dept}||${sec}`;
    setSelectedTargets(prev => {
      const exists = prev.some(t => `${t.department}||${t.section}` === key);
      if (exists) return prev.filter(t => `${t.department}||${t.section}` !== key);
      return [...prev, { department: dept, section: sec }];
    });
  }

  async function postDeadline() {
    if (!form.title || !form.dueDate) return showToast("Title and due date required", true);
    if (selectedTargets.length === 0) return showToast("Select at least one section to target", true);
    setPosting(true);
    try {
      const payload = {
        ...form,
        dueDate: new Date(form.dueDate + 'T23:59:59+05:30').toISOString(),
        targets: selectedTargets
      };
      await axios.post(`${API}/deadlines`, payload, authHeaders());
      setForm({ title: "", description: "", fileLink: "", dueDate: "" });
      setSelectedTargets([]);
      await load();
      showToast("Deadline posted successfully!");
    } catch (e) { showToast(e?.response?.data?.error || "Failed to post", true); }
    finally { setPosting(false); }
  }

  async function deleteDeadline(id) {
    if (!window.confirm('Delete this deadline? This cannot be undone.')) return;
    try {
      await axios.delete(`${API}/deadlines/${id}`, authHeaders());
      await load();
      showToast('Deadline deleted.');
    } catch (e) { showToast('Failed to delete', true); }
  }

  async function loadSubmissions(id) {
    if (expanded === id) return setExpanded(null);
    try {
      const { data } = await axios.get(`${API}/deadlines/${id}/submissions`, authHeaders());
      setDeadlines(prev => prev.map(d => d._id === id ? { ...d, submissionData: data } : d));
      setExpanded(id);
    } catch {}
  }

  async function loadNotSubmitted(id) {
    if (expandedNS === id) return setExpandedNS(null);
    try {
      const { data } = await axios.get(`${API}/deadlines/${id}/not-submitted`, authHeaders());
      setDeadlines(prev => prev.map(d => d._id === id ? { ...d, notSubmittedData: data } : d));
      setExpandedNS(id);
    } catch {}
  }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div style={S.main}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600;700&display=swap');`}</style>
      <div style={S.sectionTitle}>Post a Deadline</div>
      <div style={S.sectionSub}>Select which sections to notify, then post.</div>
      <div style={S.formCard}>
        <div style={S.row}>
          <div style={{ flex: 2 }}>
            <label style={S.label}>Title *</label>
            <input style={S.input} placeholder="e.g. Internship Consent Form" value={form.title} onChange={set("title")} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={S.label}>Due Date *</label>
            <input style={S.input} type="date" value={form.dueDate} onChange={set("dueDate")} />
          </div>
        </div>
        <label style={S.label}>Description</label>
        <input style={S.input} placeholder="Brief note for students" value={form.description} onChange={set("description")} />
        <label style={S.label}>Form / File Link</label>
        <input style={S.input} placeholder="https://drive.google.com/..." value={form.fileLink} onChange={set("fileLink")} />

        <label style={S.label}>Target Sections *</label>
        {teacherSections.length === 0
          ? <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 12 }}>No sections found in your profile.</div>
          : <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {teacherSections.map((s, i) => {
                const selected = selectedTargets.some(t => t.department === s.department && t.section === s.section);
                return (
                  <button key={i} onClick={() => toggleTarget(s.department, s.section)} style={{ padding: "6px 14px", borderRadius: 8, border: "1px solid", borderColor: selected ? "#f0c96c" : "#2a2d38", background: selected ? "#f0c96c22" : "none", color: selected ? "#f0c96c" : "#6b7280", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                    {selected ? "✓ " : ""}{s.department} - {s.section}
                  </button>
                );
              })}
            </div>
        }
        <button style={S.btnPrimary} onClick={postDeadline} disabled={posting}>{posting ? "Posting…" : "+ Post Deadline"}</button>
      </div>

      <hr style={S.divider} />
      <div style={S.sectionTitle}>Posted Deadlines</div>
      <div style={S.sectionSub}>{deadlines.length} deadline{deadlines.length !== 1 ? "s" : ""} total</div>
      {deadlines.length === 0 && <div style={S.emptyState}>No deadlines posted yet.</div>}
      {deadlines.map(d => {
        const total = d.submissions?.length ?? 0;
        return (
          <div key={d._id} style={S.card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
              <div style={S.deadlineTitle}>{d.title}</div>
              <StatusPill dueDate={d.dueDate} submitted={false} />
            </div>
            <div style={S.meta}>
              <span>📅 Due {formatDate(d.dueDate)}</span>
              <span>👤 {d.postedByName}</span>
              <span>✅ {total} submission{total !== 1 ? "s" : ""}</span>
            </div>
            <div style={{ marginBottom: 8 }}>
              {(d.targets || []).map((t, i) => (
                <span key={i} style={S.sectionTag}>{t.department} - {t.section}</span>
              ))}
            </div>
            {d.description && <div style={S.desc}>{d.description}</div>}
            {d.fileLink && <a href={d.fileLink} target="_blank" rel="noreferrer" style={S.fileLink}>🔗 View Form</a>}
            <div style={S.progressBar(Math.min(total * 10, 100))} />
            <div style={S.progressLabel}>{total} submitted</div>
            <div style={{ display: "flex", gap: 16, marginTop: 6 }}>
              <button style={{ ...S.expandBtn, color: "#dc2626" }} onClick={() => deleteDeadline(d._id)}>🗑 Delete</button>
              <button style={S.expandBtn} onClick={() => loadSubmissions(d._id)}>{expanded === d._id ? "▲ Hide submissions" : "▼ View submissions"}</button>
              <button style={{ ...S.expandBtn, color: "#d97706" }} onClick={() => loadNotSubmitted(d._id)}>{expandedNS === d._id ? "▲ Hide not submitted" : "▼ View not submitted"}</button>
            </div>
            {expanded === d._id && d.submissionData && (
              <div style={{ marginTop: 12 }}>
                {d.submissionData.submissions.length === 0
                  ? <div style={{ color: "#6b7280", fontSize: 13 }}>No submissions yet.</div>
                  : <table style={S.submissionsTable}>
                      <thead><tr><th style={S.th}>Name</th><th style={S.th}>Email</th><th style={S.th}>Submitted At</th></tr></thead>
                      <tbody>{d.submissionData.submissions.map((s, i) => (<tr key={i}><td style={S.td}>{s.studentName}</td><td style={S.td}>{s.studentEmail}</td><td style={S.td}>{formatDate(s.submittedAt)}</td></tr>))}</tbody>
                    </table>}
              </div>
            )}
            {expandedNS === d._id && d.notSubmittedData && (
              <div style={{ marginTop: 12 }}>
                {d.notSubmittedData.notSubmitted.length === 0
                  ? <div style={{ color: "#16a34a", fontSize: 13 }}>✅ All students have submitted!</div>
                  : <table style={S.submissionsTable}>
                      <thead><tr><th style={S.th}>Name</th><th style={S.th}>Email</th><th style={S.th}>Dept</th><th style={S.th}>Section</th><th style={S.th}>Status</th></tr></thead>
                      <tbody>{d.notSubmittedData.notSubmitted.map((s, i) => (
                        <tr key={i}>
                          <td style={S.td}>{s.name}</td>
                          <td style={S.td}>{s.email}</td>
                          <td style={S.td}>{s.department}</td>
                          <td style={S.td}>{s.section}</td>
                          <td style={S.td}><span style={pill("#d97706", "#fef3c7")}>Not submitted</span></td>
                        </tr>
                      ))}</tbody>
                    </table>}
              </div>
            )}
          </div>
        );
      })}
      {toast && <div style={{ ...S.toast, ...(toast.isErr ? S.errorToast : {}) }}>{toast.msg}</div>}
    </div>
  );
}

function StudentDashboard({ user }) {
  const [deadlines, setDeadlines] = useState([]);
  const [submitting, setSubmitting] = useState(null);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState("pending");

  const load = useCallback(async () => {
    const { data } = await axios.get(`${API}/deadlines`, authHeaders());
    setDeadlines(data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const showToast = (msg, isErr = false) => { setToast({ msg, isErr }); setTimeout(() => setToast(null), 3000); };

  function isSubmitted(d) {
    return d.submissions?.some(s => s.student === user.id || s.student?._id === user.id);
  }

  async function markSubmitted(d) {
    setSubmitting(d._id);
    try {
      await axios.post(`${API}/deadlines/${d._id}/submit`, { studentName: user.name, studentEmail: user.email }, authHeaders());
      await load();
      showToast(`Marked as submitted: ${d.title}`);
    } catch (e) {
      showToast(e?.response?.data?.error || "Failed", true);
    } finally { setSubmitting(null); }
  }

  const pending = deadlines.filter(d => !isSubmitted(d) && daysLeft(d.dueDate) > 0);
  const overdue = deadlines.filter(d => !isSubmitted(d) && daysLeft(d.dueDate) <= 0);
  const submitted = deadlines.filter(d => isSubmitted(d));

  const tabs = [
    { key: "pending", label: "Pending", count: pending.length, color: "#2563eb" },
    { key: "submitted", label: "Submitted", count: submitted.length, color: "#16a34a" },
    { key: "overdue", label: "Overdue", count: overdue.length, color: "#dc2626" },
  ];

  function DeadlineCard({ d }) {
    const done = isSubmitted(d);
    const days = daysLeft(d.dueDate);
    return (
      <div style={{ ...S.card, borderLeft: done ? "3px solid #16a34a" : days <= 0 ? "3px solid #dc2626" : "3px solid #2563eb" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
          <div style={S.deadlineTitle}>{d.title}</div>
          <StatusPill dueDate={d.dueDate} submitted={done} />
        </div>
        <div style={S.meta}>
          <span>📅 Due {formatDate(d.dueDate)}</span>
          <span>👨‍🏫 {d.postedByName}</span>
        </div>
        {d.description && <div style={S.desc}>{d.description}</div>}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
          {d.fileLink && <a href={d.fileLink} target="_blank" rel="noreferrer" style={S.fileLink}>🔗 Open Form</a>}
          {!done && days > 0 && (
            <button style={S.btnPrimary} onClick={() => markSubmitted(d)} disabled={submitting === d._id}>
              {submitting === d._id ? "Saving…" : "✓ Mark as Submitted"}
            </button>
          )}
        </div>
      </div>
    );
  }

  const currentList = activeTab === "pending" ? pending : activeTab === "submitted" ? submitted : overdue;

  return (
    <div style={S.main}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600;700&display=swap');`}</style>
      <div style={{ marginBottom: 8 }}>
        <div style={{ fontSize: 13, color: "#6b7280" }}>Your section: <span style={{ color: "#f0c96c", fontWeight: 600 }}>{user.department} - {user.section}</span></div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 28, background: "#16181f", borderRadius: 12, padding: 6, border: "1px solid #2a2d38" }}>
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{ flex: 1, padding: "10px 8px", borderRadius: 8, border: "none", cursor: "pointer", background: activeTab === tab.key ? tab.color : "transparent", color: activeTab === tab.key ? "#fff" : "#6b7280", fontWeight: 700, fontSize: 13, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
            <span style={{ fontSize: 20, fontWeight: 800 }}>{tab.count}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
      <div style={S.sectionTitle}>{activeTab === "pending" ? "Pending Deadlines" : activeTab === "submitted" ? "Submitted Forms" : "Overdue Deadlines"}</div>
      <div style={S.sectionSub}>{activeTab === "pending" ? "Open forms and mark them done once submitted." : activeTab === "submitted" ? "Forms you have already completed." : "These deadlines have passed. Contact your teacher if needed."}</div>
      {currentList.length === 0
        ? <div style={S.emptyState}>{activeTab === "pending" ? "🎉 No pending deadlines!" : activeTab === "submitted" ? "No submitted forms yet." : "✅ No overdue deadlines!"}</div>
        : currentList.map(d => <DeadlineCard key={d._id} d={d} />)
      }
      {toast && <div style={{ ...S.toast, ...(toast.isErr ? S.errorToast : {}) }}>{toast.msg}</div>}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } });
  function handleLogin(u) { setUser(u); }
  function handleLogout() { localStorage.removeItem("token"); localStorage.removeItem("user"); setUser(null); }
  if (!user) return <AuthScreen onLogin={handleLogin} />;
  return (
    <div style={S.root}>
      <style>{`* { box-sizing: border-box; margin: 0; padding: 0; } body { background: #0f1117; }`}</style>
      <nav style={S.topbar}>
        <div style={S.logo}>📋 DeadlineDesk</div>
        <div style={S.userBadge}>
          <span>{user.name}</span>
          <span style={S.roleBadge(user.role)}>{user.role}</span>
          <button style={S.logoutBtn} onClick={handleLogout}>Sign out</button>
        </div>
      </nav>
      {user.role === "teacher" ? <TeacherDashboard user={user} /> : <StudentDashboard user={user} />}
    </div>
  );
}
