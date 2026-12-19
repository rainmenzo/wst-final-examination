import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";

function ActionIcon({ type }) {
  if (type === "edit") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg>;
  if (type === "delete") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18m0-18 7 7m-7-7L5 10" /></svg>;
}

const initialForm = { user_id: "", subject_id: "", section_id: "", academic_period_id: "", program: "MB BSIT", year_level: "1st Year" };
const blankSchedule = { schedule_type: "lecture", day_of_week: "1", starts_at: "08:00", ends_at: "09:00", room_id: "" };
const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function InstructorManagement() {
  const [instructors, setInstructors] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [subjectSections, setSubjectSections] = useState([]);
  const [offerings, setOfferings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [scheduleOffering, setScheduleOffering] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [scheduleForm, setScheduleForm] = useState(blankSchedule);
  const [editingScheduleId, setEditingScheduleId] = useState(null);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingOfferingId, setEditingOfferingId] = useState(null);
  const [deletingOfferingId, setDeletingOfferingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeSection, setActiveSection] = useState("assignments");

  const instructorById = useMemo(() => new Map(instructors.map((item) => [item.user_id, item])), [instructors]);
  const subjectById = useMemo(() => new Map(catalog.map((item) => [item.id, item])), [catalog]);
  const periodById = useMemo(() => new Map(periods.map((item) => [item.id, item])), [periods]);

  const loadData = async () => {
    setLoading(true); setError("");
    const [teacherResult, subjectResult, periodResult, offeringResult, roomResult] = await Promise.all([
      supabase.from("teacher_profiles").select("user_id, instructor_id, fullname, email, department, is_active, created_at").order("fullname"),
      supabase.from("subjects").select("id, subject_code, subject_title, is_active").eq("is_active", true).order("subject_code"),
      supabase.from("academic_periods").select("id, academic_year, semester, term, is_active").order("academic_year", { ascending: false }),
      supabase.from("teaching_subjects").select("id, user_id, subject_id, section_id, academic_period_id, subject_code, subject_title, program, year_level, academic_year, semester, term, subject_sections(section_name, year_level)").order("subject_code"),
      supabase.from("rooms").select("id, room_code, room_name, capacity, is_active").eq("is_active", true).order("room_code"),
    ]);
    const failure = [teacherResult, subjectResult, periodResult, offeringResult, roomResult].find((result) => result.error);
    if (failure) setError(failure.error.message);
    else {
      setInstructors(teacherResult.data || []);
      setCatalog(subjectResult.data || []);
      setPeriods(periodResult.data || []);
      setOfferings(offeringResult.data || []);
      setRooms(roomResult.data || []);
      setForm((current) => ({
        ...current,
        user_id: current.user_id || teacherResult.data?.[0]?.user_id || "",
        subject_id: current.subject_id || subjectResult.data?.[0]?.id || "",
        academic_period_id: current.academic_period_id || periodResult.data?.find((item) => item.is_active)?.id || periodResult.data?.[0]?.id || "",
      }));
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (!form.subject_id) { setSubjectSections([]); return; }
    let cancelled = false;
    const loadSubjectSections = async () => {
      const { data, error: sectionError } = await supabase
        .from("subject_sections")
        .select("id, section_name, year_level")
        .eq("subject_id", form.subject_id)
        .order("section_name");
      if (cancelled) return;
      if (sectionError) {
        setSubjectSections([]);
        setError("Unable to load sections for this subject: " + sectionError.message);
      } else {
        setSubjectSections(data || []);
        setForm(current => current.section_id && !(data || []).some(item => item.id === current.section_id)
          ? { ...current, section_id: "" }
          : current);
      }
    };
    loadSubjectSections();
    return () => { cancelled = true; };
  }, [form.subject_id]);

  const changeField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const assignSubject = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const subject = subjectById.get(form.subject_id);
    const period = periodById.get(form.academic_period_id);
    if (!subject || !period || !form.user_id) {
      setError("Choose an instructor, subject, and academic period.");
      setSaving(false); return;
    }
    const duplicate = offerings.some((item) => item.id !== editingOfferingId && item.user_id === form.user_id && item.subject_id === subject.id && (item.section_id || "") === (form.section_id || "") && item.academic_period_id === period.id && item.year_level === form.year_level && (item.program || "MB BSIT") === form.program);
    if (duplicate) {
      setError("This subject is already assigned to the selected instructor for this program, year level, and academic period.");
      setSaving(false); return;
    }
    const payload = {
      user_id: form.user_id,
      subject_id: subject.id,
      section_id: form.section_id || null,
      academic_period_id: period.id,
      subject_code: subject.subject_code,
      subject_title: subject.subject_title,
      academic_year: period.academic_year,
      semester: period.semester,
      term: period.term,
      program: form.program.trim(),
      year_level: form.year_level,
    };
    const result = editingOfferingId
      ? await supabase.from("teaching_subjects").update(payload).eq("id", editingOfferingId)
      : await supabase.from("teaching_subjects").insert(payload);
    if (result.error) setError(result.error.message);
    else {
      setNotice(editingOfferingId ? "Teaching assignment updated." : "Subject assigned to instructor.");
      setEditingOfferingId(null);
      await loadData();
    }
    setSaving(false);
  };

  const editOffering = (item) => {
    setEditingOfferingId(item.id);
    setForm({ user_id: item.user_id, subject_id: item.subject_id, section_id: item.section_id || "", academic_period_id: item.academic_period_id || "", program: item.program || "MB BSIT", year_level: item.year_level || "1st Year" });
    setError(""); setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteOffering = async (item) => {
    if (!window.confirm("Delete this teaching assignment? Assignments with student enrollments cannot be deleted, to preserve classlist history.")) return;
    setDeletingOfferingId(item.id); setError(""); setNotice("");
    const { count, error: countError } = await supabase.from("classlist_enrollments").select("id", { count: "exact", head: true }).eq("teaching_subject_id", item.id);
    if (countError) { setError(countError.message); setDeletingOfferingId(null); return; }
    if (count > 0) {
      setError("This assignment has student enrollment records and cannot be deleted. Keep it to preserve classlist history.");
      setDeletingOfferingId(null); return;
    }
    const { error: deleteError } = await supabase.from("teaching_subjects").delete().eq("id", item.id);
    if (deleteError) setError(deleteError.message);
    else {
      if (editingOfferingId === item.id) { setEditingOfferingId(null); setForm(initialForm); }
      setNotice("Teaching assignment deleted.");
      await loadData();
    }
    setDeletingOfferingId(null);
  };

  const openSchedule = async (offering) => {
    setScheduleOffering(offering); setEditingScheduleId(null); setScheduleForm(blankSchedule); setError(""); setNotice("");
    const { data, error: scheduleError } = await supabase.from("teaching_schedules")
      .select("id, teaching_subject_id, room_id, schedule_type, day_of_week, starts_at, ends_at, rooms(room_code, room_name)")
      .eq("teaching_subject_id", offering.id).order("day_of_week").order("starts_at");
    if (scheduleError) setError(scheduleError.message); else setSchedules(data || []);
  };

  const saveSchedule = async (event) => {
    event.preventDefault();
    if (!scheduleOffering) return;
    setSavingSchedule(true); setError(""); setNotice("");
    const payload = { teaching_subject_id: scheduleOffering.id, room_id: scheduleForm.room_id,
      schedule_type: scheduleForm.schedule_type, day_of_week: Number(scheduleForm.day_of_week),
      starts_at: scheduleForm.starts_at, ends_at: scheduleForm.ends_at };
    if (!payload.room_id || payload.ends_at <= payload.starts_at) {
      setError("Choose a room and enter an end time later than the start time."); setSavingSchedule(false); return;
    }
    const result = editingScheduleId
      ? await supabase.from("teaching_schedules").update(payload).eq("id", editingScheduleId)
      : await supabase.from("teaching_schedules").insert(payload);
    if (result.error) setError(result.error.message);
    else {
      setNotice("Schedule saved. Database conflict checks were applied.");
      setEditingScheduleId(null); setScheduleForm(blankSchedule);
      await openSchedule(scheduleOffering);
    }
    setSavingSchedule(false);
  };

  const deleteSchedule = async (schedule) => {
    if (!window.confirm("Remove this schedule entry?")) return;
    const { error: removeError } = await supabase.from("teaching_schedules").delete().eq("id", schedule.id);
    if (removeError) setError(removeError.message);
    else { setSchedules(rows => rows.filter(row => row.id !== schedule.id)); setNotice("Schedule entry removed."); }
  };

  const toggleInstructor = async (teacher) => {
    setError(""); setNotice("");
    const { error: updateError } = await supabase.from("teacher_profiles").update({ is_active: !teacher.is_active }).eq("user_id", teacher.user_id);
    if (updateError) setError(updateError.message);
    else { setNotice(teacher.is_active ? "Instructor profile deactivated." : "Instructor profile activated."); await loadData(); }
  };

  return (
    <section className="admin-content">
      <div className="admin-page-heading"><div><p className="admin-eyebrow">PEOPLE & ACADEMIC SETUP</p><h1>Instructor Management</h1><p>Review instructor profiles and assign catalog subjects for an academic period.</p></div></div>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="admin-notice" role="status">{notice}</div>}
      <div className="instructor-management-tabs" role="tablist" aria-label="Instructor management sections">
        <button type="button" role="tab" aria-selected={activeSection === "assignments"} className={activeSection === "assignments" ? "active" : ""} onClick={() => setActiveSection("assignments")}>Teaching Assignments</button>
        <button type="button" role="tab" aria-selected={activeSection === "instructors"} className={activeSection === "instructors" ? "active" : ""} onClick={() => setActiveSection("instructors")}>Instructor Accounts</button>
      </div>
      {activeSection === "assignments" && <>
      <section className="admin-panel subject-form-panel">
        <div className="admin-panel-heading"><div><h2>{editingOfferingId ? "Update teaching assignment" : "Assign a subject"}</h2><p>Assignments create a teaching subject offering; existing student enrollments are not changed.</p></div></div>
        <form className="subject-form instructor-assignment-form" onSubmit={assignSubject}>
          <label>Instructor<select name="user_id" value={form.user_id} onChange={changeField} required><option value="">Select instructor</option>{instructors.filter((item) => item.is_active).map((item) => <option key={item.user_id} value={item.user_id}>{item.fullname} · {item.instructor_id || item.email}</option>)}</select></label>
          <label>Subject<select name="subject_id" value={form.subject_id} onChange={changeField} required><option value="">Select subject</option>{catalog.map((item) => <option key={item.id} value={item.id}>{item.subject_code} — {item.subject_title}</option>)}</select></label>
          <label>Section<select name="section_id" value={form.section_id} onChange={changeField}><option value="">Select section (optional)</option>{subjectSections.map((item) => <option key={item.id} value={item.id}>{item.section_name} · {item.year_level || "Year not set"}</option>)}</select></label>
          <label>Academic period<select name="academic_period_id" value={form.academic_period_id} onChange={changeField} required><option value="">Select period</option>{periods.map((item) => <option key={item.id} value={item.id}>{item.academic_year} · {item.semester} · {item.term}{item.is_active ? " (Active)" : ""}</option>)}</select></label>
          <label>Program<input name="program" value={form.program} onChange={changeField} required /></label>
          <label>Year level<select name="year_level" value={form.year_level} onChange={changeField}><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option><option>5th Year</option></select></label>
          <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={saving || loading || !instructors.some((item) => item.is_active) || !catalog.length || !periods.length}>{saving ? "Saving…" : editingOfferingId ? "Save assignment" : "Assign subject"}</button>{editingOfferingId && <button className="admin-refresh" type="button" onClick={() => { setEditingOfferingId(null); setForm(initialForm); }}>Cancel edit</button>}</div>
        </form>
        {(!catalog.length || !periods.length) && <p className="admin-footnote">Add an active subject and academic period before assigning a teaching load.</p>}
      </section>
      {scheduleOffering && <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Schedule · {scheduleOffering.subject_code} — {scheduleOffering.subject_title}</h2><p>{scheduleOffering.subject_sections?.section_name || "No section"} · {scheduleOffering.year_level}</p></div><button type="button" className="admin-refresh" onClick={() => { setScheduleOffering(null); setSchedules([]); }}>Close schedule</button></div>
        {!rooms.length && <p className="admin-footnote">No active rooms are available. Add or activate a room in Room Management first.</p>}
        <form className="subject-form instructor-assignment-form" onSubmit={saveSchedule}>
          <label>Schedule type<select value={scheduleForm.schedule_type} onChange={e=>setScheduleForm(v=>({...v,schedule_type:e.target.value}))}><option value="lecture">Lecture</option><option value="lab">Laboratory</option><option value="general">General subject</option></select></label>
          <label>Day<select value={scheduleForm.day_of_week} onChange={e=>setScheduleForm(v=>({...v,day_of_week:e.target.value}))}>{dayNames.map((day,index)=><option key={day} value={index+1}>{day}</option>)}</select></label>
          <label>Start time<input type="time" value={scheduleForm.starts_at} onChange={e=>setScheduleForm(v=>({...v,starts_at:e.target.value}))} required /></label>
          <label>End time<input type="time" value={scheduleForm.ends_at} onChange={e=>setScheduleForm(v=>({...v,ends_at:e.target.value}))} required /></label>
          <label>Room<select value={scheduleForm.room_id} onChange={e=>setScheduleForm(v=>({...v,room_id:e.target.value}))} required><option value="">Select active room</option>{rooms.map(room=><option key={room.id} value={room.id}>{room.room_code} — {room.room_name} (cap. {room.capacity})</option>)}</select></label>
          <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={savingSchedule||!rooms.length}>{savingSchedule?"Saving…":editingScheduleId?"Update schedule":"Add schedule"}</button>{editingScheduleId&&<button type="button" className="admin-refresh" onClick={()=>{setEditingScheduleId(null);setScheduleForm(blankSchedule);}}>Cancel edit</button>}</div>
        </form>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Day</th><th>Type</th><th>Time</th><th>Room</th><th>Actions</th></tr></thead><tbody>
          {schedules.map(row=><tr key={row.id}><td>{dayNames[row.day_of_week-1]}</td><td>{row.schedule_type==="lab"?"Laboratory":row.schedule_type==="general"?"General":"Lecture"}</td><td>{row.starts_at?.slice(0,5)}–{row.ends_at?.slice(0,5)}</td><td>{row.rooms?.room_code||"—"} · {row.rooms?.room_name||""}</td><td><div className="subject-row-actions"><button type="button" onClick={()=>{setEditingScheduleId(row.id);setScheduleForm({schedule_type:row.schedule_type,day_of_week:String(row.day_of_week),starts_at:row.starts_at.slice(0,5),ends_at:row.ends_at.slice(0,5),room_id:row.room_id});}}>Edit</button><button type="button" onClick={()=>deleteSchedule(row)}>Remove</button></div></td></tr>)}
          {!schedules.length&&<tr><td colSpan="5" className="admin-empty">No schedule entries yet.</td></tr>}
        </tbody></table></div>
        <p className="admin-footnote">Database validation prevents overlapping room, instructor, or same-section schedules. Weekly hour totals and enrolled-student overlap checks will be enforced in the next validation pass.</p>
      </section>}
      </>}
      {activeSection === "instructors" && <>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Instructor accounts</h2><p>{instructors.length} instructor profile(s)</p></div><button type="button" className="admin-refresh" onClick={loadData} disabled={loading}>Refresh</button></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Instructor ID</th><th>Name</th><th>Email</th><th>Department</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {instructors.map((teacher) => <tr key={teacher.user_id}><td>{teacher.instructor_id || "—"}</td><td><strong>{teacher.fullname}</strong></td><td>{teacher.email}</td><td>{teacher.department || "—"}</td><td><span className={teacher.is_active ? "admin-status" : "subject-inactive"}>{teacher.is_active ? "Active" : "Inactive"}</span></td><td><button className="table-icon-action" type="button" onClick={() => toggleInstructor(teacher)} title={teacher.is_active ? "Deactivate instructor" : "Activate instructor"} aria-label={teacher.is_active ? "Deactivate instructor" : "Activate instructor"}><ActionIcon type="toggle" /></button></td></tr>)}
          {!loading && instructors.length === 0 && <tr><td colSpan="6" className="admin-empty">No instructor profiles found.</td></tr>}
          {loading && <tr><td colSpan="6" className="admin-empty">Loading instructors…</td></tr>}
        </tbody></table></div>
      </section>
      <section className="admin-panel instructor-load-panel">
        <div className="admin-panel-heading"><div><h2>Teaching assignments</h2><p>Current subject offerings linked to instructor profiles.</p></div></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Instructor</th><th>Subject</th><th>Section</th><th>Program / Year</th><th>Academic period</th><th>Actions</th></tr></thead><tbody>
          {offerings.map((item) => { const teacher = instructorById.get(item.user_id); const subject = subjectById.get(item.subject_id); const period = periodById.get(item.academic_period_id); return <tr key={item.id}><td>{teacher?.fullname || "Instructor profile not found"}</td><td><strong>{subject?.subject_code || item.subject_code}</strong> — {subject?.subject_title || item.subject_title}</td><td>{(item.subject_sections ? item.subject_sections.section_name + " · " + (item.subject_sections.year_level || "Year not set") : "—")}</td><td>{item.program || "—"} · {item.year_level}</td><td>{period ? [period.academic_year, period.semester, period.term].join(" · ") : [item.academic_year, item.semester, item.term].filter(Boolean).join(" · ")}</td><td><div className="table-icon-actions"><button className="table-icon-action" type="button" onClick={() => openSchedule(item)} title="Manage schedule" aria-label="Manage schedule">◷</button><button className="table-icon-action" type="button" onClick={() => editOffering(item)} title="Edit assignment" aria-label="Edit assignment"><ActionIcon type="edit" /></button><button className="table-icon-action danger" type="button" onClick={() => deleteOffering(item)} disabled={deletingOfferingId === item.id} title="Delete assignment" aria-label="Delete assignment"><ActionIcon type="delete" /></button></div></td></tr>; })}
          {!loading && offerings.length === 0 && <tr><td colSpan="6" className="admin-empty">No teaching assignments found.</td></tr>}
          {loading && <tr><td colSpan="5" className="admin-empty">Loading assignments…</td></tr>}
        </tbody></table></div>
        <p className="admin-footnote">Creating new login accounts is intentionally not handled in the browser. It requires a trusted server-side Supabase Auth Admin function; never place a service-role key in frontend code.</p>
      </section>
      </>}
    </section>
  );
}
