import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import "./ActivityRubrics.css";

const blankLevel = () => ({ label: "Excellent", points: "5", description: "" });
const blankCriterion = () => ({ title: "", description: "", levels: [blankLevel(), { label: "Good", points: "4", description: "" }, { label: "Satisfactory", points: "3", description: "" }, { label: "Needs improvement", points: "2", description: "" }, { label: "Poor", points: "1", description: "" }] });
const blankForm = () => ({ title: "", description: "", teaching_subject_id: "", school_year: "", semester: "1st Semester", activity_type: "group", due_at: "", criteria: [blankCriterion()] });
const fullName = (s) => [s?.firstname, s?.lastname].filter(Boolean).join(" ") || s?.studentid || "Unnamed student";

export default function ActivityRubrics({ teacher, teachingSubjectId = null }) {
  const [offerings, setOfferings] = useState([]);
  const [activities, setActivities] = useState([]);
  const [form, setForm] = useState(blankForm);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [classStudents, setClassStudents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [groupNo, setGroupNo] = useState("");
  const [groupMembers, setGroupMembers] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [gradeActivity, setGradeActivity] = useState(null);
  const [gradeRoster, setGradeRoster] = useState([]);
  const [gradeValues, setGradeValues] = useState({});

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const [offeringResult, activityResult] = await Promise.all([
      supabase.from("teaching_subjects").select("id,user_id,subject_id,academic_period_id,program,year_level,subjects!inner(subject_code,subject_title,is_active),academic_periods(academic_year,semester,term)").eq("user_id", teacher.user_id).eq("subjects.is_active", true).order("subject_id"),
      (teachingSubjectId ? supabase.from("activity_projects").select("*,activity_rubric_criteria(id,title,description,sort_order,activity_rubric_levels(id,label,points,description,sort_order)),activity_groups(id,group_no,activity_group_members(id,student_id,students(id,studentid,firstname,lastname)))").eq("instructor_id", teacher.user_id).eq("teaching_subject_id", teachingSubjectId).order("created_at", { ascending: false }) : supabase.from("activity_projects").select("*,activity_rubric_criteria(id,title,description,sort_order,activity_rubric_levels(id,label,points,description,sort_order)),activity_groups(id,group_no,activity_group_members(id,student_id,students(id,studentid,firstname,lastname)))").eq("instructor_id", teacher.user_id).order("created_at", { ascending: false }))
    ]);
    if (offeringResult.error) setError(offeringResult.error.message);
    else setOfferings(offeringResult.data || []);
    if (activityResult.error) setError(activityResult.error.message);
    else setActivities(activityResult.data || []);
    setLoading(false);
  }, [teacher.user_id, teachingSubjectId]);

  useEffect(() => { if (teachingSubjectId) setForm(v => ({...v, teaching_subject_id: teachingSubjectId})); load(); }, [load, teachingSubjectId]);

  const selectedOffering = offerings.find((o) => o.id === form.teaching_subject_id);
  const totalPoints = useMemo(() => form.criteria.reduce((sum, c) => sum + Math.max(0, ...c.levels.map((l) => Number(l.points) || 0)), 0), [form.criteria]);

  const updateCriterion = (index, patch) => setForm((v) => ({ ...v, criteria: v.criteria.map((c, i) => i === index ? { ...c, ...patch } : c) }));
  const updateLevel = (ci, li, patch) => setForm((v) => ({ ...v, criteria: v.criteria.map((c, i) => i === ci ? { ...c, levels: c.levels.map((l, j) => j === li ? { ...l, ...patch } : l) } : c) }));

  const reset = () => { setForm(blankForm()); setEditing(null); setError(""); setNotice(""); };
  const startEdit = (activity) => {
    setEditing(activity.id);
    setForm({ title: activity.title, description: activity.description || "", teaching_subject_id: activity.teaching_subject_id, school_year: activity.school_year, semester: activity.semester, activity_type: activity.activity_type, due_at: activity.due_at ? activity.due_at.slice(0,16) : "", criteria: (activity.activity_rubric_criteria || []).sort((a,b)=>a.sort_order-b.sort_order).map(c => ({ title:c.title, description:c.description || "", levels:(c.activity_rubric_levels || []).sort((a,b)=>a.sort_order-b.sort_order).map(l=>({label:l.label,points:String(l.points),description:l.description})) })) });
    setSelected(null); setError(""); setNotice("");
    window.scrollTo({top:0,behavior:"smooth"});
  };

  const saveActivity = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    if (!form.criteria.length || form.criteria.some(c => !c.title.trim() || !c.levels.length || c.levels.some(l => !l.label.trim() || !l.description.trim() || l.points === "" || Number(l.points) < 0))) {
      setError("Complete every criterion and every level description and point value."); setSaving(false); return;
    }
    const offering = offerings.find(o => o.id === form.teaching_subject_id);
    if (!offering) { setError("Select one of your teaching subject offerings."); setSaving(false); return; }
    const period = offering.academic_periods || {};
    const payload = { instructor_id: teacher.user_id, teaching_subject_id: offering.id, title: form.title.trim(), description: form.description.trim() || null, year_and_section: [offering.year_level, offering.program].filter(Boolean).join(" · "), school_year: period.academic_year || form.school_year.trim(), semester: period.semester || form.semester, activity_type: form.activity_type, due_at: form.due_at ? new Date(form.due_at).toISOString() : null };
    try {
      let activityId = editing;
      if (editing) {
        const { error: e } = await supabase.from("activity_projects").update(payload).eq("id", editing);
        if (e) throw e;
        const oldCriteria = await supabase.from("activity_rubric_criteria").select("id").eq("activity_id", editing);
        if (oldCriteria.error) throw oldCriteria.error;
        for (const old of oldCriteria.data || []) { const {error:de}=await supabase.from("activity_rubric_criteria").delete().eq("id",old.id); if(de) throw de; }
      } else {
        const { data, error: e } = await supabase.from("activity_projects").insert(payload).select("id").single();
        if (e) throw e; activityId = data.id;
      }
      for (const [ci, criterion] of form.criteria.entries()) {
        const { data: savedCriterion, error: ce } = await supabase.from("activity_rubric_criteria").insert({ activity_id: activityId, title: criterion.title.trim(), description: criterion.description.trim() || null, sort_order: ci }).select("id").single();
        if (ce) throw ce;
        const levels = criterion.levels.map((level, li) => ({ criterion_id: savedCriterion.id, label: level.label.trim(), points: Number(level.points), description: level.description.trim(), sort_order: li }));
        const { error: le } = await supabase.from("activity_rubric_levels").insert(levels);
        if (le) throw le;
      }
      setNotice(editing ? "Activity and rubric updated." : "Activity and rubric created as a draft.");
      reset(); await load();
    } catch (e) { setError(e.message || "Unable to save activity."); }
    setSaving(false);
  };

  const openGroups = async (activity) => {
    setSelected(activity); setError(""); setNotice(""); setClassStudents([]); setGroups([]);
    const [enrollmentResult, groupResult] = await Promise.all([
      supabase.from("classlist_enrollments").select("student_id,section,year_level").eq("teaching_subject_id", activity.teaching_subject_id).eq("enrollment_status", "enrolled"),
      supabase.from("activity_groups").select("id,group_no,activity_group_members(id,student_id,students(id,studentid,firstname,lastname))").eq("activity_id", activity.id).order("group_no")
    ]);
    if (enrollmentResult.error) setError(enrollmentResult.error.message);
    else {
      const ids = (enrollmentResult.data || []).map(r => r.student_id);
      if (ids.length) { const {data,error:e}=await supabase.from("students").select("id,studentid,firstname,lastname,year_level,section").in("id",ids).order("lastname"); if(e) setError(e.message); else setClassStudents(data || []); }
    }
    if (groupResult.error) setError(groupResult.error.message); else setGroups(groupResult.data || []);
  };

  const createGroup = async () => {
    if (!selected || !groupNo.trim()) return;
    setSaving(true); setError(""); setNotice("");
    const {data,error:e}=await supabase.from("activity_groups").insert({activity_id:selected.id,group_no:groupNo.trim()}).select("id,group_no").single();
    if(e) setError(e.message); else { setGroups(v=>[...v,data]); setGroupNo(""); setNotice("Group created."); }
    setSaving(false);
  };

  const addMember = async (group) => {
    const studentId = groupMembers[group.id];
    if (!studentId) return;
    setSaving(true); setError(""); setNotice("");
    const {error:e}=await supabase.from("activity_group_members").insert({group_id:group.id,student_id:studentId});
    if(e) setError(e.code === "23505" ? "This student is already in the group." : e.message);
    else { setNotice("Student assigned to group."); await openGroups(selected); }
    setSaving(false);
  };

  const publish = async (activity) => {
    setSaving(true); setError(""); setNotice("");
    const {data:groupRows,error:ge}=await supabase.from("activity_groups").select("id").eq("activity_id",activity.id);
    if(ge) setError(ge.message);
    else if(!groupRows?.length && activity.activity_type === "group") setError("Create at least one group before publishing.");
    else {
      const {error:e}=await supabase.from("activity_projects").update({status:activity.status==="published"?"closed":"published"}).eq("id",activity.id);
      if(e) setError(e.message); else { setNotice(activity.status==="published"?"Activity closed.":"Activity published to assigned students."); await load(); }
    }
    setSaving(false);
  };

  const openGradebook = async (activity) => {
    setGradeActivity(activity); setError(""); setNotice("");
    const {data:enrollmentRows,error:e}=await supabase.from("classlist_enrollments").select("student_id,section").eq("teaching_subject_id",activity.teaching_subject_id).eq("enrollment_status","enrolled");
    if(e){setError(e.message);return;}
    const ids=(enrollmentRows||[]).map(x=>x.student_id);
    if(!ids.length){setGradeRoster([]);return;}
    const [{data:people,error:pe},{data:grades,error:ge}]=await Promise.all([
      supabase.from("students").select("id,studentid,firstname,lastname,section").in("id",ids).order("lastname"),
      supabase.from("activity_assessment_grades").select("student_id,score,max_score,status,feedback").eq("activity_id",activity.id)
    ]);
    if(pe||ge){setError(pe?.message||ge?.message);return;}
    const gradeMap=new Map((grades||[]).map(g=>[g.student_id,g]));
    const roster=(people||[]).map(s=>({...s,grade:gradeMap.get(s.id)||null}));
    setGradeRoster(roster);
    setGradeValues(Object.fromEntries(roster.map(s=>[s.id,s.grade?{score:String(s.grade.score),max_score:String(s.grade.max_score),status:s.grade.status,feedback:s.grade.feedback||""}:{score:"",max_score:String((activity.activity_rubric_criteria||[]).reduce((sum,c)=>sum+Math.max(0,...(c.activity_rubric_levels||[]).map(l=>Number(l.points)||0)),0)),status:"graded",feedback:""}])));
  };

  const saveStudentGrade = async (student) => {
    if(!gradeActivity)return;
    const value=gradeValues[student.id]||{};
    const score=Number(value.score),max=Number(value.max_score);
    if(value.status==="graded"&&(!Number.isFinite(score)||!Number.isFinite(max)||max<=0||score<0||score>max)){setError("Enter a valid score between zero and the maximum score.");return;}
    setSaving(true);setError("");setNotice("");
    const payload={activity_id:gradeActivity.id,student_id:student.id,score:value.status==="graded"?score:0,max_score:max>0?max:1,feedback:value.feedback?.trim()||null,status:value.status,graded_by:teacher.user_id};
    const {error:e}=await supabase.from("activity_assessment_grades").upsert(payload,{onConflict:"activity_id,student_id"});
    if(e)setError(e.message);else{setNotice("Grade/status saved for "+fullName(student)+".");await openGradebook(gradeActivity);}
    setSaving(false);
  };

  return <section className="ar-page">
    <header className="ar-heading"><div><p className="ar-eyebrow">INSTRUCTOR WORKSPACE</p><h1>{teachingSubjectId ? "Class Assessments" : "Activity &amp; Project Rubrics"}</h1><p>Create assessments, design multi-level rubrics, and assign student groups.</p></div><button className="ar-secondary" onClick={load} disabled={loading}>Refresh</button></header>
    {error && <div className="ar-alert">{error}</div>}{notice && <div className="ar-notice">{notice}</div>}
    <section className="ar-panel">
      <div className="ar-panel-head"><div><h2>{editing ? "Edit activity and rubric" : "Create an activity or project"}</h2><p>Each criterion can have its own performance levels and descriptions. Maximum rubric points are calculated automatically.</p></div></div>
      <form onSubmit={saveActivity} className="ar-form">
        <label>Activity / project title<input value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))} required placeholder="e.g. CRUD Operations Project"/></label>
        <label>Teaching subject<select disabled={Boolean(teachingSubjectId)} value={form.teaching_subject_id} onChange={e=>{const o=offerings.find(x=>x.id===e.target.value);setForm(v=>({...v,teaching_subject_id:e.target.value,school_year:o?.academic_year||v.school_year,semester:o?.semester||v.semester}));}} required><option value="">Select your subject offering</option>{offerings.map(o=><option key={o.id} value={o.id}>{o.subjects?.subject_code || "Subject"} — {o.subjects?.subject_title || "Untitled subject"} · {o.program} · {o.year_level} · {o.academic_periods?.academic_year || "Academic year not set"} · {o.academic_periods?.semester || "Semester not set"}</option>)}</select></label>
        {selectedOffering && <div className="ar-context"><span>{selectedOffering.subjects?.subject_code} — {selectedOffering.subjects?.subject_title}</span><span>{selectedOffering.program} · {selectedOffering.year_level}</span><span>{selectedOffering.academic_periods?.academic_year} · {selectedOffering.academic_periods?.semester} · {selectedOffering.academic_periods?.term}</span></div>}
        <label>Description<textarea rows="3" value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))} placeholder="Instructions and expected output"/></label>
        <div className="ar-grid"><label>School year<input value={form.school_year} onChange={e=>setForm(v=>({...v,school_year:e.target.value}))} required placeholder="2026–2027"/></label><label>Semester<select value={form.semester} onChange={e=>setForm(v=>({...v,semester:e.target.value}))}><option>1st Semester</option><option>2nd Semester</option><option>Summer</option></select></label><label>Activity type<select value={form.activity_type} onChange={e=>setForm(v=>({...v,activity_type:e.target.value}))}><option value="group">Group activity / project</option><option value="individual">Individual activity</option></select></label><label>Due date<input type="datetime-local" value={form.due_at} onChange={e=>setForm(v=>({...v,due_at:e.target.value}))}/></label></div>
        <div className="ar-rubric-head"><div><h3>Grading criteria</h3><p>{form.criteria.length} criteria · {totalPoints} maximum points</p></div><button type="button" className="ar-secondary" onClick={()=>setForm(v=>({...v,criteria:[...v.criteria,blankCriterion()]}))}>+ Add criterion</button></div>
        {form.criteria.map((criterion,ci)=><article className="ar-criterion" key={ci}><div className="ar-criterion-head"><strong>Criterion {ci+1}</strong><button type="button" className="ar-text-button" onClick={()=>setForm(v=>({...v,criteria:v.criteria.filter((_,i)=>i!==ci)}))} disabled={form.criteria.length===1}>Remove</button></div><label>Criterion title<input value={criterion.title} onChange={e=>updateCriterion(ci,{title:e.target.value})} placeholder="e.g. Technical implementation" required/></label><label>What is being assessed? (optional)<textarea rows="2" value={criterion.description} onChange={e=>updateCriterion(ci,{description:e.target.value})}/></label>
          <div className="ar-level-head"><strong>Performance levels</strong><button type="button" className="ar-text-button" onClick={()=>updateCriterion(ci,{levels:[...criterion.levels,{label:"New level",points:"0",description:""}]})}>+ Add level</button></div>
          {criterion.levels.map((level,li)=><div className="ar-level" key={li}><label>Level name<input value={level.label} onChange={e=>updateLevel(ci,li,{label:e.target.value})} required/></label><label>Points<input type="number" min="0" step="0.01" value={level.points} onChange={e=>updateLevel(ci,li,{points:e.target.value})} required/></label><label className="ar-level-description">Level description<textarea rows="2" value={level.description} onChange={e=>updateLevel(ci,li,{description:e.target.value})} required placeholder="Describe the expected performance at this level"/></label><button type="button" className="ar-remove-level" onClick={()=>updateCriterion(ci,{levels:criterion.levels.filter((_,i)=>i!==li)})} disabled={criterion.levels.length===1}>Remove level</button></div>)}
        </article>)}
        <div className="ar-form-actions"><strong>Maximum score: {totalPoints} points</strong><button className="ar-primary" type="submit" disabled={saving||!offerings.length}>{saving?"Saving…":editing?"Update activity":"Save as draft"}</button>{editing&&<button type="button" className="ar-secondary" onClick={reset}>Cancel</button>}</div>
      </form>
      {!offerings.length&&!loading&&<p className="ar-empty">No teaching subject offerings are assigned to this instructor yet. Ask the administrator to assign your subjects first.</p>}
    </section>
    <section className="ar-panel"><div className="ar-panel-head"><div><h2>Your activities and projects</h2><p>{activities.length} activity record(s)</p></div></div>
      {loading?<p className="ar-empty">Loading activities…</p>:activities.length===0?<p className="ar-empty">No activities created yet.</p>:<div className="ar-activity-list">{activities.map(a=><article className="ar-activity" key={a.id}><div className="ar-activity-main"><span className={"ar-status "+a.status}>{a.status}</span><h3>{a.title}</h3><p>{a.description||"No description provided."}</p><small>{a.year_and_section} · {a.school_year} · {a.semester} · {a.activity_type==="group"?"Group activity":"Individual activity"}</small><small>{(a.activity_rubric_criteria||[]).length} criteria · Max {(a.activity_rubric_criteria||[]).reduce((s,c)=>s+Math.max(0,...(c.activity_rubric_levels||[]).map(l=>Number(l.points)||0)),0)} points</small></div><div className="ar-activity-actions"><button className="ar-secondary" onClick={()=>startEdit(a)} disabled={a.status!=="draft"}>Edit rubric</button><button className="ar-secondary" onClick={()=>openGroups(a)}>Manage groups</button><button className="ar-secondary" onClick={()=>openGradebook(a)}>Grade class</button><button className="ar-primary" onClick={()=>publish(a)} disabled={saving||a.status==="closed"}>{a.status==="published"?"Close activity":"Publish"}</button></div></article>)}</div>}
    </section>
    {gradeActivity&&<section className="ar-panel"><div className="ar-panel-head"><div><h2>Gradebook · {gradeActivity.title}</h2><p>Record a score or mark a student missing / not complied.</p></div><button className="ar-secondary" onClick={()=>setGradeActivity(null)}>Close gradebook</button></div><div className="ar-table-wrap"><table className="ar-table"><thead><tr><th>Student</th><th>Score</th><th>Maximum</th><th>Status</th><th>Feedback</th><th>Action</th></tr></thead><tbody>{gradeRoster.map(student=>{const value=gradeValues[student.id]||{};return <tr key={student.id}><td><strong>{fullName(student)}</strong><small>{student.studentid}</small></td><td><input type="number" min="0" step="0.01" value={value.score||""} disabled={value.status!=="graded"} onChange={e=>setGradeValues(v=>({...v,[student.id]:{...v[student.id],score:e.target.value}}))}/></td><td><input type="number" min="0.01" step="0.01" value={value.max_score||""} onChange={e=>setGradeValues(v=>({...v,[student.id]:{...v[student.id],max_score:e.target.value}}))}/></td><td><select value={value.status||"graded"} onChange={e=>setGradeValues(v=>({...v,[student.id]:{...v[student.id],status:e.target.value}}))}><option value="graded">Graded</option><option value="missing">Missing</option><option value="not_complied">Not complied</option></select></td><td><input value={value.feedback||""} onChange={e=>setGradeValues(v=>({...v,[student.id]:{...v[student.id],feedback:e.target.value}}))} placeholder="Optional feedback"/></td><td><button className="ar-primary" onClick={()=>saveStudentGrade(student)} disabled={saving}>{saving?"Saving…":"Save"}</button></td></tr>})}{!gradeRoster.length&&<tr><td colSpan="6">No enrolled students.</td></tr>}</tbody></table></div></section>}
    {selected&&<section className="ar-panel"><div className="ar-panel-head"><div><h2>Groups · {selected.title}</h2><p>Assign enrolled students from this subject offering.</p></div><button className="ar-secondary" onClick={()=>setSelected(null)}>Close</button></div><div className="ar-create-group"><label>Group number<input value={groupNo} onChange={e=>setGroupNo(e.target.value)} placeholder="e.g. 1 or A"/></label><button className="ar-primary" onClick={createGroup} disabled={saving||!groupNo.trim()}>Create group</button></div>
      {groups.map(g=><article className="ar-group" key={g.id}><h3>Group {g.group_no}</h3><ul>{(g.activity_group_members||[]).map(m=><li key={m.id}>{fullName(m.students)} <span>{m.students?.studentid}</span><button className="ar-text-button" onClick={async()=>{const {error:e}=await supabase.from("activity_group_members").delete().eq("id",m.id);if(e)setError(e.message);else openGroups(selected);}}>Remove</button></li>)}</ul><div className="ar-add-member"><select value={groupMembers[g.id]||""} onChange={e=>setGroupMembers(v=>({...v,[g.id]:e.target.value}))}><option value="">Choose enrolled student</option>{classStudents.filter(s=>!(g.activity_group_members||[]).some(m=>m.student_id===s.id)).map(s=><option key={s.id} value={s.id}>{fullName(s)} · {s.studentid}</option>)}</select><button className="ar-secondary" onClick={()=>addMember(g)} disabled={saving||!groupMembers[g.id]}>Assign student</button></div></article>)}
      {!groups.length&&<p className="ar-empty">No groups yet. Create the first group above.</p>}
    </section>}
  </section>;
}
