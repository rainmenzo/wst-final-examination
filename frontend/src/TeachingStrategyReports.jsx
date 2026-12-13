import { useCallback, useEffect, useMemo, useState } from "react";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { supabase } from "./lib/supabase";
import "./TeachingStrategyReports.css";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const BUCKET = "teaching-strategy-assets";
const TYPES = ["Oral Recitation", "Quiz", "Activity", "Discussion", "Laboratory Activity", "Other"];
const STRATEGY_TITLES = ["Think-Pair-Share", "Collaborative Learning", "Group Discussion", "Lecture-Discussion", "Demonstration", "Problem-Based Learning", "Project-Based Learning", "Peer Teaching", "Flipped Classroom", "Hands-On Activity", "Guided Practice", "Other"];
const SECTIONS = ["A", "B", "C", "D", "E"];
const LESSON_OPTIONS = Array.from({ length: 8 }, (_, index) => index + 1);
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const TERMS = ["Midterm", "Final Term", "Whole Semester"];
const SEMESTERS = ["1st Semester", "2nd Semester", "Summer"];

const clean = (v = "") => String(v).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

const dateLabel = (value) => value
  ? new Date(value + (String(value).length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" })
  : "";

const defaultStrategy = () => ({
  id: null, strategy_title: "", activity_date: new Date().toISOString().slice(0, 10),
  assessment_type: "Discussion", topics: "", lesson_number: "", year_and_section: "", caption: "", status: "draft", files: [], remove_image_ids: []
});

export default function TeachingStrategyReports({ teacher, onBack }) {
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [subject, setSubject] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [strategies, setStrategies] = useState([]);
  const [activeTab, setActiveTab] = useState("strategies");
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [subjectForm, setSubjectForm] = useState({
    subject_code: "", year_level: "1st Year", subject_title: "",
    academic_year: "", semester: "1st Semester", term: "Midterm"
  });
  const [lessonTitle, setLessonTitle] = useState("");
  const [strategy, setStrategy] = useState(defaultStrategy());
  const [editing, setEditing] = useState(false);
  const [captionManuallyEdited, setCaptionManuallyEdited] = useState(false);
  const [syllabusFile, setSyllabusFile] = useState(null);
  const [syllabusLessons, setSyllabusLessons] = useState([]);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: queryError } = await supabase
      .from("teaching_subjects").select("*").order("created_at", { ascending: false });
    if (queryError) setError(queryError.message);
    else {
      setSubjects(data || []);
      if (data?.length && !subjectId) setSubjectId(data[0].id);
    }
    setLoading(false);
  }, [subjectId]);

  const loadSubjectContent = useCallback(async (id) => {
    if (!id) { setSubject(null); setLessons([]); setStrategies([]); return; }
    const [subjectResult, lessonResult, strategyResult] = await Promise.all([
      supabase.from("teaching_subjects").select("*").eq("id", id).single(),
      supabase.from("teaching_lessons").select("*").eq("subject_id", id).order("lesson_order"),
      supabase.from("teaching_strategies").select("*, teaching_strategy_images(*)").eq("subject_id", id).order("activity_date", { ascending: false })
    ]);
    const problem = subjectResult.error || lessonResult.error || strategyResult.error;
    if (problem) { setError(problem.message); return; }
    setSubject(subjectResult.data);
    setLessons(lessonResult.data || []);
    const prepared = await Promise.all((strategyResult.data || []).map(async (item) => ({
      ...item,
      teaching_strategy_images: await Promise.all((item.teaching_strategy_images || [])
        .sort((a, b) => a.sort_order - b.sort_order)
        .map(async (img) => {
          const { data: signed, error: signedError } = await supabase.storage
            .from(BUCKET).createSignedUrl(img.storage_path, 60 * 60);
          if (signedError) throw signedError;
          return { ...img, url: signed.signedUrl };
        }))
    })));
    setStrategies(prepared);
    setError("");
  }, []);

  useEffect(() => { loadSubjects(); }, [loadSubjects]);
  useEffect(() => { if (subjectId) loadSubjectContent(subjectId); }, [subjectId, loadSubjectContent]);

  const updateSubjectField = (key, val) => setSubjectForm((p) => ({ ...p, [key]: val }));
  const createSubject = async (e) => {
    e.preventDefault(); setSaving(true); setError(""); setNotice("");
    const payload = { ...subjectForm, user_id: teacher.user_id };
    const { data, error: insertError } = await supabase.from("teaching_subjects").insert(payload).select().single();
    if (insertError) setError(insertError.message);
    else {
      setSubjects((p) => [data, ...p]); setSubjectId(data.id);
      setShowSubjectForm(false);
      setSubjectForm({ subject_code: "", year_level: "1st Year", subject_title: "", academic_year: "", semester: "1st Semester", term: "Midterm" });
      setNotice("Subject and academic assignment created.");
    }
    setSaving(false);
  };

  const addLesson = async (e) => {
    e.preventDefault();
    if (!lessonTitle.trim() || !subjectId) return;
    const { data, error: insertError } = await supabase.from("teaching_lessons")
      .insert({ subject_id: subjectId, lesson_title: lessonTitle.trim(), lesson_order: lessons.length + 1, source: "manual" })
      .select().single();
    if (insertError) setError(insertError.message);
    else { setLessons((p) => [...p, data]); setLessonTitle(""); }
  };

  const deleteLesson = async (id) => {
    const { error: deleteError } = await supabase.from("teaching_lessons").delete().eq("id", id);
    if (deleteError) setError(deleteError.message);
    else setLessons((p) => p.filter((item) => item.id !== id));
  };

  const extractSyllabus = async () => {
    if (!syllabusFile || !subjectId) return;
    setExtracting(true); setError(""); setSyllabusLessons([]);
    try {
      const bytes = await syllabusFile.arrayBuffer();
      const pdf = await getDocument({ data: bytes }).promise;
      const lines = [];
      for (let pageNo = 1; pageNo <= pdf.numPages; pageNo += 1) {
        const page = await pdf.getPage(pageNo);
        const text = await page.getTextContent();
        const pageLines = [];
        let currentY = null;
        for (const item of text.items) {
          if (!item.str?.trim()) continue;
          const y = Math.round(item.transform?.[5] || 0);
          if (currentY === null || Math.abs(y - currentY) > 3) {
            pageLines.push(item.str.trim());
          } else {
            pageLines[pageLines.length - 1] += ` ${item.str.trim()}`;
          }
          currentY = y;
        }
        lines.push(...pageLines);
      }
      const candidates = [...new Set(lines.map((x) => x.replace(/\s+/g, " ").trim()).filter((x) => x.length > 4 && x.length < 180))]
        .filter((x) => /^(lesson|module|unit|topic|week|chapter|\d+(\.\d+)*[.)\s-])/i.test(x) || /\b(HTML|CSS|JavaScript|PHP|database|web|programming|security|system)\b/i.test(x));
      setSyllabusLessons(candidates.slice(0, 100));
      if (!candidates.length) setNotice("Text was extracted, but lesson headings were not detected automatically. Add the lessons manually.");
    } catch (err) { setError("Unable to read this PDF. Try a text-based PDF or encode the lessons manually. " + err.message); }
    setExtracting(false);
  };

  const saveSyllabus = async () => {
    if (!syllabusFile || !subject) return;
    setSaving(true); setError("");
    const path = `${teacher.user_id}/syllabi/${subject.id}/${Date.now()}-${syllabusFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, syllabusFile, { upsert: false });
    if (uploadError) { setError(uploadError.message); setSaving(false); return; }
    const { error: updateError } = await supabase.from("teaching_subjects")
      .update({ syllabus_file_path: path, syllabus_file_name: syllabusFile.name }).eq("id", subject.id);
    if (updateError) setError(updateError.message);
    else { setSubject((p) => ({ ...p, syllabus_file_path: path, syllabus_file_name: syllabusFile.name })); setNotice("Syllabus PDF uploaded."); }
    setSaving(false);
  };

  const importSyllabusLessons = async () => {
    if (!syllabusLessons.length || !subjectId) return;
    setSaving(true);
    const payload = syllabusLessons.map((title, i) => ({ subject_id: subjectId, lesson_title: title, lesson_order: lessons.length + i + 1, source: "syllabus" }));
    const { data, error: insertError } = await supabase.from("teaching_lessons").insert(payload).select();
    if (insertError) setError(insertError.message);
    else { setLessons((p) => [...p, ...(data || [])]); setSyllabusLessons([]); setNotice(`${data.length} syllabus lesson headings added. Review and edit your lesson list as needed.`); }
    setSaving(false);
  };

  const startEdit = (item) => {
    setStrategy({
      id: item.id, strategy_title: item.strategy_title, activity_date: item.activity_date,
      assessment_type: item.assessment_type, topics: item.topics || "",
      lesson_number: item.lesson_number ? String(item.lesson_number) : (String(item.topics || "").match(/Lesson\s*(\d+)/i)?.[1] || ""), year_and_section: item.year_and_section || "",
      caption: item.caption || "", caption_is_manual: Boolean(item.caption_is_manual), status: item.status, files: [], remove_image_ids: []
    });
    setCaptionManuallyEdited(Boolean(item.caption_is_manual));
    setEditing(true); setActiveTab("strategies");
  };

  const selectedLessonTitle = strategy.lesson_number ? `Lesson ${strategy.lesson_number}` : "";
  const generatedCaption = strategy.activity_date && strategy.assessment_type &&
    selectedLessonTitle && subject && strategy.year_and_section
    ? `These photos were taken on ${dateLabel(strategy.activity_date)}, during the ${strategy.assessment_type} regarding ${selectedLessonTitle}, in the ${subject.subject_title} subject, for ${strategy.year_and_section}.`
    : "";

  useEffect(() => {
    if (!captionManuallyEdited) {
      setStrategy((current) => ({ ...current, caption: generatedCaption }));
    }
  }, [generatedCaption, captionManuallyEdited]);

  const addPhotoFiles = (fileList) => {
    const chosen = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    const existingCount = (strategies.find((x) => x.id === strategy.id)?.teaching_strategy_images || [])
      .filter((img) => !strategy.remove_image_ids.includes(img.id)).length;
    const available = Math.max(0, 3 - existingCount - strategy.files.length);
    if (chosen.length > available) setNotice(`Only ${available} additional photo(s) can be added. The maximum is three photos per report.`);
    setStrategy((p) => ({ ...p, files: [...p.files, ...chosen.slice(0, available)] }));
  };

  const removeExistingPhoto = async (image) => {
    const { error: storageError } = await supabase.storage.from(BUCKET).remove([image.storage_path]);
    if (storageError) { setError(storageError.message); return; }
    const { error: rowError } = await supabase.from("teaching_strategy_images").delete().eq("id", image.id);
    if (rowError) { setError(rowError.message); return; }
    setStrategies((current) => current.map((entry) => entry.id === strategy.id
      ? { ...entry, teaching_strategy_images: entry.teaching_strategy_images.filter((img) => img.id !== image.id) }
      : entry));
  };

  const saveStrategy = async (e) => {
    e.preventDefault();
    if (!subjectId) return;
    setSaving(true); setError(""); setNotice("");
    const existingImages = (strategies.find((x) => x.id === strategy.id)?.teaching_strategy_images || [])
      .filter((img) => !strategy.remove_image_ids.includes(img.id));
    if (existingImages.length + strategy.files.length > 3) {
      setError(`This strategy already has ${existingImages.length} photo(s). A maximum of three photos is allowed.`);
      setSaving(false); return;
    }
    const payload = {
      subject_id: subjectId, strategy_title: strategy.strategy_title.trim(),
      activity_date: strategy.activity_date, assessment_type: strategy.assessment_type,
      topics: selectedLessonTitle || strategy.topics.trim(),
      lesson_number: strategy.lesson_number ? Number(strategy.lesson_number) : null,
      year_and_section: strategy.year_and_section,
      caption: strategy.caption.trim(), caption_is_manual: captionManuallyEdited, status: strategy.status
    };
    const result = strategy.id
      ? await supabase.from("teaching_strategies").update(payload).eq("id", strategy.id).select().single()
      : await supabase.from("teaching_strategies").insert(payload).select().single();
    if (result.error) { setError(result.error.message); setSaving(false); return; }
    const saved = result.data;
    const existing = existingImages;
    for (let i = 0; i < strategy.files.length; i += 1) {
      const file = strategy.files[i];
      const path = `${teacher.user_id}/strategies/${saved.id}/${Date.now()}-${i}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: false });
      if (uploadError) { setError(uploadError.message); setSaving(false); return; }
      const { error: imageError } = await supabase.from("teaching_strategy_images").insert({
        strategy_id: saved.id, storage_path: path, file_name: file.name, sort_order: existing.length + i + 1
      });
      if (imageError) { setError(imageError.message); setSaving(false); return; }
    }
    await loadSubjectContent(subjectId);
    setStrategy(defaultStrategy()); setEditing(false); setCaptionManuallyEdited(false);
    setNotice("Teaching strategy saved successfully.");
    setSaving(false);
  };

  const deleteStrategy = async (id) => {
    if (!window.confirm("Delete this strategy and its photo records?")) return;
    const { error: deleteError } = await supabase.from("teaching_strategies").delete().eq("id", id);
    if (deleteError) setError(deleteError.message);
    else { setStrategies((p) => p.filter((x) => x.id !== id)); setNotice("Strategy deleted."); }
  };

  const reportHtml = useMemo(() => {
    if (!subject) return "";
    const strategySections = strategies.map((item) => {
      const photos = (item.teaching_strategy_images || []).map((img) => `<img src="${clean(img.url)}" alt="${clean(img.file_name)}">`).join("");
      const caption = item.caption || `These photos were taken on ${dateLabel(item.activity_date)}, during the ${item.assessment_type} regarding ${item.topics}, in the ${subject.subject_title} subject, for ${item.year_and_section || subject.year_level}.`;
      return `<section class="strategy"><h2>${clean(item.strategy_title)}</h2><div class="photos">${photos}</div><p class="caption">${clean(caption)}</p></section>`;
    }).join("");
    return `<article class="report-page">
      <header class="report-header">
        <p>Republic of the Philippines</p><p><strong>OCCIDENTAL MINDORO STATE COLLEGE</strong></p>
        <p>Mamburao, Occidental Mindoro</p><p>Website: www.omsc.edu.ph&nbsp;&nbsp; Email address: bsit.mamburao@omsc.ph.education</p>
        <p>Cell Phone Number: 0905-493-6316</p>
        <div class="degree-divider"></div><h2>Bachelor of Science in Information Technology</h2>
        <h1>Strategy Used</h1>
        <p class="assignment">${clean(subject.subject_code)} · ${clean(subject.subject_title)} · ${clean(subject.year_level)}<br>${clean(subject.academic_year)} · ${clean(subject.semester)} · ${clean(subject.term)}</p>
      </header>
      ${strategySections || "<p>No teaching strategies have been recorded for this subject.</p>"}
    </article>`;
  }, [subject, strategies]);

  const exportReportHtml = reportHtml
    .replace(/<p class="assignment">[\\s\\S]*?<\\/p>/, "")
    .replace(/(<section class="strategy">)\\s*<h2>[\\s\\S]*?<\\/h2>/g, "$1");

  const openPrint = () => {
    const w = window.open("", "_blank");
    if (!w) { setError("Allow pop-ups to open the printable report."); return; }
    w.document.write(`<!doctype html><html><head><title>Teaching Strategy Report</title><style>
      @page{size:8.5in 13in;margin:.86in .68in .19in}
      *{box-sizing:border-box}body{font-family:"Times New Roman",serif;color:#111;font-size:11pt;line-height:1;text-align:center}
      .report-header{text-align:center;margin-bottom:24px}.report-header p{margin:2px 0;font-size:10pt} .degree-divider{border-top:3px double #111;margin:8px auto 4px;width:100%}
      .report-header strong{font-size:11pt}.report-header h2{font-family:"Old English Text MT",serif;font-size:14pt;font-weight:normal;margin:4px 0}
      .report-header h1{font-size:16pt;margin:12px 0}.assignment{margin-top:12px!important}
      .strategy{page-break-inside:avoid;margin:22px 0;text-align:center}.strategy h2{text-align:center;font-size:13pt}
      .photos{display:flex;flex-direction:column;align-items:center;gap:10px}.photos:empty{display:none}
      .photos img{display:block;width:4in;height:3in;object-fit:cover}.caption{text-align:center;line-height:1;margin-top:14px}
      @media screen{body{max-width:8.5in;margin:20px auto;padding:0 .68in}}
    </style></head><body>${exportReportHtml}</body></html>`);
    w.document.close(); w.focus(); w.print();
  };

  const downloadWord = () => {
    const doc = `<!doctype html><html><head><meta charset="utf-8"><style>
      @page{size:8.5in 13in;margin:.86in .68in .19in}
      body{font-family:"Times New Roman";font-size:11pt;line-height:1;text-align:center}.report-header{text-align:center}
      .report-header p{font-size:10pt;margin:2px}.report-header strong{font-size:11pt}
      .report-header h2{font-family:"Old English Text MT";font-size:14pt;font-weight:normal;margin:4px 0}.degree-divider{border-top:3px double #111;margin:8px auto 4px;width:100%}
      .strategy{page-break-inside:avoid;margin:22px 0;text-align:center}.strategy h2{text-align:center;font-size:13pt}
      .photos{display:flex;flex-direction:column;align-items:center;gap:10px}.photos img{display:block;width:4in;height:3in;object-fit:cover}
      .caption{text-align:center;line-height:1;margin-top:14px}
    </style></head><body>${reportHtml}</body></html>`;
    const blob = new Blob(["\ufeff", doc], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url;
    link.download = `Strategy-Used-${(subject?.subject_code || "report").replace(/[^a-z0-9_-]/gi, "_")}.doc`;
    link.click(); URL.revokeObjectURL(url);
  };

  return (
    <main className="tsr-shell">
      <header className="tsr-header">
        <div><p className="tsr-eyebrow">FACULTY WORKSPACE</p><h1>Teaching Strategy Report Generator</h1>
          <p>Welcome, {teacher.fullname}. Prepare, organize, and export your teaching strategy documentation.</p></div>
        <div className="tsr-header-actions"><button className="tsr-btn tsr-btn-ghost" onClick={onBack}>Back to Teacher Dashboard</button></div>
      </header>
      {error && <div className="tsr-alert">{error}</div>}
      {notice && <div className="tsr-notice">{notice}</div>}
      <section className="tsr-workspace">
        <aside className="tsr-sidebar">
          <div className="tsr-sidebar-title"><h2>My Subjects</h2><button className="tsr-btn tsr-btn-small" onClick={() => setShowSubjectForm((v) => !v)}>+ Add</button></div>
          {loading ? <p className="tsr-muted">Loading subjects…</p> : subjects.map((item) => (
            <button key={item.id} className={`tsr-subject-link ${subjectId === item.id ? "active" : ""}`} onClick={() => { setSubjectId(item.id); setStrategy(defaultStrategy()); setEditing(false); setCaptionManuallyEdited(false); }}>
              <strong>{item.subject_code}</strong><span>{item.subject_title}</span><small>{item.academic_year} · {item.term}</small>
            </button>
          ))}
          {!loading && !subjects.length && <p className="tsr-muted">No subjects yet. Add your first subject.</p>}
        </aside>
        <div className="tsr-main">
          {showSubjectForm && <form className="tsr-panel tsr-subject-form" onSubmit={createSubject}>
            <div className="tsr-panel-heading"><div><h2>Add Subject / Teaching Assignment</h2><p>Each record is private to your teacher account.</p></div><button type="button" className="tsr-icon-btn" onClick={() => setShowSubjectForm(false)}>×</button></div>
            <div className="tsr-form-grid">
              <label>Subject Code<input required value={subjectForm.subject_code} onChange={(e) => updateSubjectField("subject_code", e.target.value)} placeholder="e.g. WST 1" /></label>
              <label>Year Level<select value={subjectForm.year_level} onChange={(e) => updateSubjectField("year_level", e.target.value)}>{YEARS.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="tsr-span-2">Subject Title<input required value={subjectForm.subject_title} onChange={(e) => updateSubjectField("subject_title", e.target.value)} placeholder="Web Systems and Technology" /></label>
              <label>Academic Year<input required value={subjectForm.academic_year} onChange={(e) => updateSubjectField("academic_year", e.target.value)} placeholder="2026–2027" /></label>
              <label>Semester<select value={subjectForm.semester} onChange={(e) => updateSubjectField("semester", e.target.value)}>{SEMESTERS.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label>Term<select value={subjectForm.term} onChange={(e) => updateSubjectField("term", e.target.value)}>{TERMS.map((x) => <option key={x}>{x}</option>)}</select></label>
            </div>
            <button className="tsr-btn tsr-btn-primary" disabled={saving}>{saving ? "Saving…" : "Save Subject"}</button>
          </form>}

          {!subject ? <section className="tsr-empty"><div className="tsr-empty-icon">▤</div><h2>Select or add a subject</h2><p>Your strategies, syllabus lessons, and consolidated report will be organized under each subject and academic assignment.</p><button className="tsr-btn tsr-btn-primary" onClick={() => setShowSubjectForm(true)}>Add your first subject</button></section> : <>
            <div className="tsr-subject-heading"><div><p className="tsr-eyebrow">{subject.subject_code} · {subject.year_level}</p><h2>{subject.subject_title}</h2><p>{subject.academic_year} · {subject.semester} · {subject.term}</p></div>
              <div className="tsr-export-actions"><button className="tsr-btn tsr-btn-ghost" onClick={downloadWord}>Download Word</button><button className="tsr-btn tsr-btn-primary" onClick={openPrint}>Print / Save PDF</button></div>
            </div>
            <nav className="tsr-tabs"><button className={activeTab === "strategies" ? "active" : ""} onClick={() => setActiveTab("strategies")}>Teaching Strategies ({strategies.length})</button><button className={activeTab === "syllabus" ? "active" : ""} onClick={() => setActiveTab("syllabus")}>Syllabus & Lessons ({lessons.length})</button><button className={activeTab === "preview" ? "active" : ""} onClick={() => setActiveTab("preview")}>Live Report Preview</button></nav>
            {activeTab === "strategies" && <div className="tsr-content-grid">
              <form className="tsr-panel tsr-strategy-form" onSubmit={saveStrategy}>
                <div className="tsr-panel-heading"><div><h3>{editing ? "Edit Teaching Strategy" : "Add Teaching Strategy"}</h3><p>Save a draft or mark it as final for documentation.</p></div>{editing && <button type="button" className="tsr-btn tsr-btn-small tsr-btn-ghost" onClick={() => { setStrategy(defaultStrategy()); setEditing(false); setCaptionManuallyEdited(false); }}>Cancel</button>}</div>
                <label>Subject Title<select required value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setStrategy(defaultStrategy()); setEditing(false); setCaptionManuallyEdited(false); }}><option value="">Select subject</option>{subjects.map((item) => <option key={item.id} value={item.id}>{item.subject_title}</option>)}</select></label>
                <label>Strategy Title<select required value={strategy.strategy_title} onChange={(e) => setStrategy((p) => ({ ...p, strategy_title: e.target.value }))}><option value="">Select strategy</option>{STRATEGY_TITLES.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
                <div className="tsr-form-grid">
                  <label>Date<input type="date" required value={strategy.activity_date} onChange={(e) => setStrategy((p) => ({ ...p, activity_date: e.target.value }))} /></label>
                  <label>Assessment Type<select value={strategy.assessment_type} onChange={(e) => setStrategy((p) => ({ ...p, assessment_type: e.target.value }))}>{TYPES.map((x) => <option key={x}>{x}</option>)}</select></label>
                </div>
                <label>Lesson<select required value={strategy.lesson_number} onChange={(e) => setStrategy((p) => ({ ...p, lesson_number: e.target.value }))}>
                  <option value="">Select lesson</option>
                  {LESSON_OPTIONS.map((number) => <option key={number} value={number}>Lesson {number}</option>)}
                </select></label>
                <label>Year and Section<select required value={strategy.year_and_section} onChange={(e) => setStrategy((p) => ({ ...p, year_and_section: e.target.value }))}>
                  <option value="">Select year and section</option>
                  {SECTIONS.map((section) => <option key={section} value={`BSIT ${String(subject.year_level || "").match(/\\d/)?.[0] || "1"}-${section}`}>{`BSIT ${String(subject.year_level || "").match(/\\d/)?.[0] || "1"}-${section}`}</option>)}
                </select></label>
                <label>Caption / Description<textarea rows="4" value={strategy.caption} onChange={(e) => { setCaptionManuallyEdited(true); setStrategy((p) => ({ ...p, caption: e.target.value })); }} placeholder="Complete the required fields to generate a caption automatically." /></label>
                <button type="button" className="tsr-btn tsr-btn-ghost tsr-caption-refresh" onClick={() => { setCaptionManuallyEdited(false); setStrategy((p) => ({ ...p, caption: generatedCaption })); }}>Regenerate Caption</button>
                <div className="tsr-photo-inputs">
                  <label>Take Photo (camera)<input type="file" accept="image/*" capture="environment" onChange={(e) => { addPhotoFiles(e.target.files); e.target.value = ""; }} /></label>
                  <label>Upload Existing Photos<input type="file" accept="image/*" multiple onChange={(e) => { addPhotoFiles(e.target.files); e.target.value = ""; }} /></label>
                </div>
                <p className="tsr-field-hint">Maximum 3 photos. Images retain their original quality; previews and report layouts use a 4:3 crop without stretching.</p>
                {(strategies.find((x) => x.id === strategy.id)?.teaching_strategy_images || []).map((img) => (
                  <div className="tsr-photo-edit" key={img.id}><img src={img.url} alt={img.file_name} /><span>{img.file_name}</span><button type="button" onClick={() => removeExistingPhoto(img)}>Remove</button></div>
                ))}
                {strategy.files.map((file, index) => <div className="tsr-photo-edit" key={`${file.name}-${file.lastModified}-${index}`}><img src={URL.createObjectURL(file)} alt={file.name} /><span>{file.name}</span><button type="button" onClick={() => setStrategy((p) => ({ ...p, files: p.files.filter((_, i) => i !== index) }))}>Remove</button></div>)}
                <p className="tsr-muted">{(strategies.find((x) => x.id === strategy.id)?.teaching_strategy_images || []).length + strategy.files.length} / 3 photos selected.</p>
                <label>Report Status<select value={strategy.status} onChange={(e) => setStrategy((p) => ({ ...p, status: e.target.value }))}><option value="draft">Draft</option><option value="final">Final</option></select></label>
                <button className="tsr-btn tsr-btn-primary" disabled={saving}>{saving ? "Saving…" : editing ? "Update Strategy" : "Save Strategy"}</button>
              </form>
              <div className="tsr-strategy-list">{strategies.map((item) => <article className="tsr-panel tsr-strategy-card" key={item.id}>
                <div className="tsr-card-top"><div><span className={`tsr-status ${item.status}`}>{item.status}</span><h3>{item.strategy_title}</h3><p>{dateLabel(item.activity_date)} · {item.assessment_type}</p></div><div className="tsr-card-actions"><button onClick={() => startEdit(item)}>Edit</button><button onClick={() => deleteStrategy(item.id)}>Delete</button></div></div>
                <p>{item.topics}</p><div className="tsr-photo-strip">{(item.teaching_strategy_images || []).map((img) => <img key={img.id} src={img.url} alt={img.file_name} />)}</div>
              </article>)}
              {!strategies.length && <div className="tsr-empty tsr-empty-compact"><h3>No strategies recorded yet</h3><p>Add your first teaching strategy using the form.</p></div>}</div>
            </div>}
            {activeTab === "syllabus" && <div className="tsr-panel">
              <div className="tsr-panel-heading"><div><h3>Syllabus Integration</h3><p>Upload a PDF syllabus, extract possible lesson headings, or encode lessons manually.</p></div></div>
              <div className="tsr-upload-row"><label className="tsr-file-field">Syllabus PDF<input type="file" accept="application/pdf,.pdf" onChange={(e) => setSyllabusFile(e.target.files?.[0] || null)} /></label><button className="tsr-btn tsr-btn-ghost" disabled={!syllabusFile || saving} onClick={saveSyllabus}>Upload PDF</button><button className="tsr-btn tsr-btn-primary" disabled={!syllabusFile || extracting} onClick={extractSyllabus}>{extracting ? "Extracting…" : "Extract Lesson Headings"}</button></div>
              {subject.syllabus_file_name && <p className="tsr-success">Uploaded syllabus: {subject.syllabus_file_name}</p>}
              {syllabusLessons.length > 0 && <div className="tsr-extracted"><div className="tsr-panel-heading"><div><h4>Review extracted headings ({syllabusLessons.length})</h4><p>PDF text extraction is a suggestion. Check the lesson titles before importing.</p></div><button className="tsr-btn tsr-btn-primary" onClick={importSyllabusLessons} disabled={saving}>Import All</button></div>{syllabusLessons.map((line, i) => <div className="tsr-extracted-line" key={i}>{line}</div>)}</div>}
              <form className="tsr-manual-lesson" onSubmit={addLesson}><label>Manually Add Lesson / Topic<input value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} placeholder="Enter lesson title…" /></label><button className="tsr-btn tsr-btn-primary">Add Lesson</button></form>
              <div className="tsr-lesson-list"><h4>Encoded Lessons ({lessons.length})</h4>{lessons.map((item, i) => <div className="tsr-lesson-row" key={item.id}><span>{i + 1}. {item.lesson_title}</span><small>{item.source === "syllabus" ? "From syllabus" : "Manual"}</small><button onClick={() => deleteLesson(item.id)}>Remove</button></div>)}{!lessons.length && <p className="tsr-muted">No lessons have been encoded yet.</p>}</div>
            </div>}
            {activeTab === "preview" && <div className="tsr-preview-wrap"><div className="tsr-preview-toolbar"><span>Consolidated report · {strategies.length} strategy entries</span><div><button className="tsr-btn tsr-btn-ghost" onClick={downloadWord}>Download Word</button><button className="tsr-btn tsr-btn-primary" onClick={openPrint}>Print / Save PDF</button></div></div><div className="tsr-paper" dangerouslySetInnerHTML={{ __html: reportHtml }} /></div>}
          </>}
        </div>
      </section>
    </main>
  );
}
