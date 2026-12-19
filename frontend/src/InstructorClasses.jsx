import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import "./InstructorClasses.css";
import ActivityRubrics from "./ActivityRubrics";

const studentName = (s) => [s?.firstname, s?.lastname].filter(Boolean).join(" ") || "Unnamed student";
const dayMap = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function InstructorClasses({ teacher }) {
  const [offerings,setOfferings]=useState([]);
  const [selectedId,setSelectedId]=useState("");
  const [enrollments,setEnrollments]=useState([]);
  const [students,setStudents]=useState([]);
  const [query,setQuery]=useState("");
  const [matches,setMatches]=useState([]);
  const [showDropped,setShowDropped]=useState(false);
  const [yearFilter,setYearFilter]=useState("all");
  const [semesterFilter,setSemesterFilter]=useState("all");
  const [sexFilter,setSexFilter]=useState("all");
  const [statusFilter,setStatusFilter]=useState("all");
  const [schedules,setSchedules]=useState([]);
  const [activeTab,setActiveTab]=useState("classlist");
  const [gradeRows,setGradeRows]=useState([]);
  const [leaderboardLoading,setLeaderboardLoading]=useState(false);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const selected=offerings.find(x=>x.id===selectedId)||null;
  const studentMap=useMemo(()=>new Map(students.map(x=>[x.id,x])),[students]);
  const visibleOfferings=useMemo(()=>offerings.filter(x=>(yearFilter==="all"||(x.academic_year||"")===yearFilter)&&(semesterFilter==="all"||(x.semester||x.term||"")===semesterFilter)),[offerings,yearFilter,semesterFilter]);
  const visibleRows=useMemo(()=>enrollments.filter(x=>(showDropped||x.enrollment_status==="enrolled")&&(statusFilter==="all"||x.enrollment_status===statusFilter)&&(sexFilter==="all"||studentMap.get(x.student_id)?.sex===sexFilter)),[enrollments,showDropped,statusFilter,sexFilter,studentMap]);

  const loadOfferings=useCallback(async()=>{
    const {data,error:e}=await supabase.from("teaching_subjects").select("id,user_id,subject_id,section_id,academic_period_id,subject_code,subject_title,program,year_level,academic_year,semester,term,subjects!inner(is_active),subject_sections(section_name)").eq("user_id",teacher.user_id).eq("subjects.is_active",true).order("subject_code");
    if(e) throw e;
    setOfferings(data||[]);
    setSelectedId(current=>(data||[]).some(x=>x.id===current)?current:(data?.[0]?.id||""));
  },[teacher.user_id]);

  const loadClasslist=useCallback(async(subjectId=selectedId)=>{
    if(!subjectId){setEnrollments([]);setStudents([]);return;}
    const {data,error:e}=await supabase.from("classlist_enrollments").select("id,teaching_subject_id,student_id,enrollment_status,program,year_level,section,enrolled_at").eq("teaching_subject_id",subjectId).order("enrolled_at",{ascending:false});
    if(e) throw e;
    const ids=[...new Set((data||[]).map(x=>x.student_id).filter(Boolean))];
    let people=[];
    if(ids.length){
      const result=await supabase.from("students").select("id,studentid,firstname,lastname,email,sex,program,year_level,section,is_active").in("id",ids);
      if(result.error) throw result.error;
      people=result.data||[];
    }
    setEnrollments(data||[]);setStudents(people);
    const {data: scheduleRows,error:scheduleError}=await supabase.from("teaching_schedules").select("id,schedule_type,day_of_week,starts_at,ends_at,rooms(room_code,room_name)").eq("teaching_subject_id",subjectId).order("day_of_week").order("starts_at");
    if(scheduleError) throw scheduleError;
    setSchedules(scheduleRows||[]);
  },[selectedId]);

  const refresh=useCallback(async()=>{
    setLoading(true);setError("");
    try{await loadOfferings();}catch(e){setError(e.message||"Unable to load assigned classes.");}
    finally{setLoading(false);}
  },[loadOfferings]);

  useEffect(()=>{refresh();},[refresh]);
  useEffect(()=>{
    if(!selectedId){setEnrollments([]);setStudents([]);return;}
    loadClasslist(selectedId).catch(e=>setError(e.message||"Unable to load this classlist."));
  },[selectedId,loadClasslist]);

  const searchStudents=async(event)=>{
    event.preventDefault();
    if(!selected)return;
    const term=query.trim();
    if(term.length<2){setError("Enter at least two characters to search students.");return;}
    setBusy("search");setError("");setNotice("");
    const pattern=`%${term.replace(/[%_,]/g," ")}%`;
    let request=supabase.from("students").select("id,studentid,firstname,lastname,email,program,year_level,section,is_active").eq("is_active",true).or(`studentid.ilike.${pattern},firstname.ilike.${pattern},lastname.ilike.${pattern}`).limit(30).order("lastname");
    if(selected.program) request=request.eq("program",selected.program);
    if(selected.year_level) request=request.eq("year_level",selected.year_level);
    if(selected.subject_sections?.section_name) request=request.eq("section",selected.subject_sections.section_name);
    const {data,error:e}=await request;
    if(e)setError(e.message);
    else{
      const enrolled=new Set(enrollments.filter(x=>x.enrollment_status==="enrolled").map(x=>x.student_id));
      setMatches((data||[]).filter(x=>!enrolled.has(x.id)));
      if(!(data||[]).length)setNotice("No eligible students matched that search.");
    }
    setBusy("");
  };

  const saveEnrollment=async(student,existing=null)=>{
    if(!selected||!student)return;
    if(selected.program&&student.program!==selected.program){setError("This student belongs to a different program.");return;}
    if(selected.year_level&&student.year_level!==selected.year_level){setError("This student belongs to a different year level.");return;}
    if(selected.subject_sections?.section_name&&student.section!==selected.subject_sections.section_name){setError("This student belongs to a different section.");return;}
    const key=existing?.id||student.id;setBusy(String(key));setError("");setNotice("");
    const result=existing
      ? await supabase.from("classlist_enrollments").update({enrollment_status:"enrolled",program:student.program,year_level:student.year_level,section:selected.subject_sections?.section_name||student.section}).eq("id",existing.id)
      : await supabase.from("classlist_enrollments").insert({teaching_subject_id:selected.id,student_id:student.id,enrollment_status:"enrolled",program:student.program,year_level:student.year_level,section:selected.subject_sections?.section_name||student.section});
    if(result.error)setError(result.error.code==="23505"?"This student already has an enrollment record for this class.":result.error.message);
    else{setNotice(`${studentName(student)} successfully ${existing?"reactivated in":"added to"} ${selected.subject_code}.`);setMatches(old=>old.filter(x=>x.id!==student.id));await loadClasslist(selected.id);}
    setBusy("");
  };

  const dropEnrollment=async(row)=>{
    setBusy(String(row.id));setError("");setNotice("");
    const {error:e}=await supabase.from("classlist_enrollments").update({enrollment_status:"dropped"}).eq("id",row.id);
    if(e)setError(e.message);
    else{setNotice(`${studentName(studentMap.get(row.student_id))} was removed. Enrollment history is retained.`);await loadClasslist(selectedId);}
    setBusy("");
  };

  const loadLeaderboard=useCallback(async()=>{if(!selectedId){setGradeRows([]);return;}setLeaderboardLoading(true);const {data,error:e}=await supabase.from("activity_assessment_grades").select("student_id,score,max_score,status,activity_projects!inner(teaching_subject_id,instructor_id)").eq("status","graded").eq("activity_projects.teaching_subject_id",selectedId).eq("activity_projects.instructor_id",teacher.user_id);if(e)setError(e.message);else setGradeRows(data||[]);setLeaderboardLoading(false);},[selectedId,teacher.user_id]);
  useEffect(()=>{if(activeTab==="leaderboard")loadLeaderboard();},[activeTab,selectedId,loadLeaderboard]);
  const leaderboard=useMemo(()=>{const ids=new Set(enrollments.filter(x=>x.enrollment_status==="enrolled").map(x=>x.student_id));const grouped=new Map();gradeRows.forEach(g=>{if(!ids.has(g.student_id))return;const row=grouped.get(g.student_id)||{student_id:g.student_id,earned:0,possible:0,count:0};row.earned+=Number(g.score)||0;row.possible+=Number(g.max_score)||0;row.count++;grouped.set(g.student_id,row);});return [...grouped.values()].map(x=>({...x,average:x.possible?x.earned/x.possible*100:0,student:studentMap.get(x.student_id)})).sort((a,b)=>b.average-a.average);},[enrollments,gradeRows,studentMap]);

  const enrolledCount=enrollments.filter(x=>x.enrollment_status==="enrolled").length;
  const droppedCount=enrollments.filter(x=>x.enrollment_status!=="enrolled").length;

  return <section className="ic-page">
    <header className="ic-heading"><div><p className="ic-eyebrow">INSTRUCTOR WORKSPACE</p><h1>My Classes</h1><p>Manage class enrollment, assessments, and student progress.</p></div><button className="ic-button secondary" type="button" onClick={refresh} disabled={loading}>{loading?"Refreshing…":"Refresh"}</button></header>
    {error&&<div className="ic-alert" role="alert">{error}</div>}{notice&&<div className="ic-notice" role="status">{notice}</div>}
    <section className="ic-panel"><div className="ic-panel-head"><div><h2>Assigned subject offerings</h2><p>Only classes assigned to your instructor account are shown.</p></div><span className="ic-count">{offerings.length} classes</span></div>
<<<<<<< Updated upstream
      {loading?<p className="ic-empty">Loading assigned classes…</p>:offerings.length?<><div className="ic-filters"><label>Academic year<select value={yearFilter} onChange={e=>setYearFilter(e.target.value)}><option value="all">All academic years</option>{[...new Set(offerings.map(x=>x.academic_year).filter(Boolean))].map(v=><option key={v}>{v}</option>)}</select></label><label>Semester<select value={semesterFilter} onChange={e=>setSemesterFilter(e.target.value)}><option value="all">All semesters</option>{[...new Set(offerings.map(x=>x.semester||x.term).filter(Boolean))].map(v=><option key={v}>{v}</option>)}</select></label></div><div className="ic-class-cards">{visibleOfferings.map(x=><button type="button" className={`ic-class-card ${selectedId===x.id?"selected":""}`} key={x.id} onClick={()=>{setSelectedId(x.id);setMatches([]);setQuery("");setError("");setNotice("");setActiveTab("classlist");}}><strong>{x.subject_code}</strong><span>{x.subject_title}</span><small>{x.year_level||"Year not set"} · Section {x.subject_sections?.section_name||"—"}</small><small>{[x.academic_year,x.semester||x.term].filter(Boolean).join(" · ")}</small></button>)}</div></>:<p className="ic-empty">No subject offerings are currently assigned to your account.</p>}
=======
      {loading?<p className="ic-empty">Loading assigned classes…</p>:offerings.length?<><div className="ic-filters"><label>Academic year<select value={yearFilter} onChange={e=>setYearFilter(e.target.value)}><option value="all">All academic years</option>{[...new Set(offerings.map(x=>x.academic_year).filter(Boolean))].map(v=><option key={v}>{v}</option>)}</select></label><label>Semester<select value={semesterFilter} onChange={e=>setSemesterFilter(e.target.value)}><option value="all">All semesters</option>{[...new Set(offerings.map(x=>x.semester||x.term).filter(Boolean))].map(v=><option key={v}>{v}</option>)}</select></label></div><div className="ic-class-cards">{visibleOfferings.map(x=><button type="button" className={`ic-class-card ${selectedId===x.id?"selected":""}`} key={x.id} onClick={()=>{setSelectedId(x.id);setMatches([]);setQuery("");setError("");setNotice("");}}><strong>{x.subject_code}</strong><span>{x.subject_title}</span><small>{x.year_level||"Year not set"} · Section {x.subject_sections?.section_name||"—"}</small><small>{[x.academic_year,x.semester||x.term].filter(Boolean).join(" · ")}</small></button>)}</div></>:<p className="ic-empty">No subject offerings are currently assigned to your account.</p>}
>>>>>>> Stashed changes
      {selected&&<><div className="ic-details"><span><small>Program</small><strong>{selected.program||"—"}</strong></span><span><small>Year level</small><strong>{selected.year_level||"—"}</strong></span><span><small>Section</small><strong>{selected.subject_sections?.section_name||"All sections"}</strong></span><span><small>Academic year</small><strong>{selected.academic_year||"—"}</strong></span><span><small>Semester / Term</small><strong>{[selected.semester,selected.term].filter(Boolean).join(" · ")||"—"}</strong></span></div><div className="ic-schedule"><h3>Class schedule</h3>{schedules.length?schedules.map(s=><span key={s.id}>{dayMap[s.day_of_week]} · {s.starts_at.slice(0,5)}–{s.ends_at.slice(0,5)} · {s.schedule_type==="lab"?"Laboratory":s.schedule_type==="general"?"General":"Lecture"} · {s.rooms?.room_code||"Room TBD"}</span>):<p>No schedule has been published for this class yet.</p>}</div></>}
    </section>
    {selected&&<>
      <nav className="ic-class-tabs" aria-label="Class workspace tabs"><button type="button" className={activeTab==="classlist"?"active":""} onClick={()=>setActiveTab("classlist")}>Classlist</button><button type="button" className={activeTab==="leaderboard"?"active":""} onClick={()=>setActiveTab("leaderboard")}>Leaderboard</button><button type="button" className={activeTab==="assessment"?"active":""} onClick={()=>setActiveTab("assessment")}>Assessment</button></nav>
      {activeTab==="classlist"&&<>
        <section className="ic-panel"><div className="ic-panel-head"><div><h2>Class enrollment</h2><p>Only active students matching this offering’s program, year level, and selected section can be added.</p></div></div>
          <div className="ic-stats"><div><span>Currently enrolled</span><strong>{enrolledCount}</strong></div><div><span>Dropped / historical</span><strong>{droppedCount}</strong></div></div>
          <form className="ic-search" onSubmit={searchStudents}><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search eligible students by name or student ID…"/><button className="ic-button" type="submit" disabled={busy==="search"}>{busy==="search"?"Searching…":"Search students"}</button></form>
          {matches.length>0&&<div className="ic-table-wrap"><table className="ic-table"><thead><tr><th>Student ID</th><th>Student</th><th>Program / Year / Section</th><th>Action</th></tr></thead><tbody>{matches.map(student=>{const dropped=enrollments.find(x=>x.student_id===student.id&&x.enrollment_status!=="enrolled");return <tr key={student.id}><td>{student.studentid}</td><td><strong>{studentName(student)}</strong></td><td>{[student.program,student.year_level,student.section].filter(Boolean).join(" · ")}</td><td><button className="ic-button small" type="button" disabled={Boolean(busy)} onClick={()=>saveEnrollment(student,dropped||null)}>{busy===String(dropped?.id||student.id)?"Saving…":dropped?"Reactivate":"Add student"}</button></td></tr>;})}</tbody></table></div>}
        </section>
        <section className="ic-panel"><div className="ic-panel-head"><div><h2>Classlist</h2><p>{enrolledCount} enrolled · {droppedCount} dropped / historical records</p></div><label className="ic-toggle"><input type="checkbox" checked={showDropped} onChange={e=>setShowDropped(e.target.checked)}/> Show dropped</label></div><div className="ic-filters"><label>Sex<select value={sexFilter} onChange={e=>setSexFilter(e.target.value)}><option value="all">All</option><option value="Male">Male</option><option value="Female">Female</option></select></label><label>Status<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="enrolled">Enrolled</option><option value="dropped">Dropped</option></select></label></div>
          <div className="ic-table-wrap"><table className="ic-table"><thead><tr><th>Student ID</th><th>Student name</th><th>Program</th><th>Year</th><th>Section</th><th>Status</th><th>Action</th></tr></thead><tbody>{visibleRows.map(row=>{const s=studentMap.get(row.student_id);return <tr key={row.id}><td>{s?.studentid||"—"}</td><td><strong>{studentName(s)}</strong></td><td>{s?.program||row.program||"—"}</td><td>{s?.year_level||row.year_level||"—"}</td><td>{s?.section||row.section||"—"}</td><td><span className={row.enrollment_status==="enrolled"?"ic-status active":"ic-status"}>{row.enrollment_status}</span></td><td>{row.enrollment_status==="enrolled"?<button className="ic-button danger small" type="button" disabled={Boolean(busy)} onClick={()=>dropEnrollment(row)}>{busy===String(row.id)?"Saving…":"Remove"}</button>:<span className="ic-muted">Search to reactivate</span>}</td></tr>;})}{!visibleRows.length&&<tr><td colSpan="7" className="ic-empty">No enrollment records for this class yet.</td></tr>}</tbody></table></div>
          <p className="ic-footnote">Removing a student marks the enrollment as dropped. Student accounts, exam attempts, and enrollment history are not deleted.</p>
        </section>
      </>}
      {activeTab==="leaderboard"&&<section className="ic-panel"><div className="ic-panel-head"><div><h2>Class leaderboard</h2><p>Ranked by average percentage across graded assessments.</p></div><button className="ic-button secondary" onClick={loadLeaderboard} disabled={leaderboardLoading}>Refresh</button></div>{leaderboardLoading?<p className="ic-empty">Loading leaderboard…</p>:<div className="ic-table-wrap"><table className="ic-table"><thead><tr><th>Rank</th><th>Student</th><th>Student ID</th><th>Section</th><th>Assessment average</th></tr></thead><tbody>{leaderboard.map((row,index)=><tr key={row.student_id}><td>#{index+1}</td><td><strong>{studentName(row.student)}</strong></td><td>{row.student?.studentid||"—"}</td><td>{row.student?.section||"—"}</td><td>{row.average.toFixed(2)}%</td></tr>)}{!leaderboard.length&&<tr><td colSpan="5" className="ic-empty">No graded assessments for this class yet.</td></tr>}</tbody></table></div>}</section>}
      {activeTab==="assessment"&&<ActivityRubrics teacher={teacher} teachingSubjectId={selected.id}/>}
    </>}
  </section>;
}
