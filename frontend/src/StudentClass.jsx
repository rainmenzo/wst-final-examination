import { useCallback, useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import "./StudentClass.css";

const instructorName = (profile) => profile?.fullname || profile?.name || "Instructor not listed";

export default function StudentClass({ onOpenExam, student: authenticatedStudent }) {
  const [classes, setClasses] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [yearFilter,setYearFilter]=useState("all");
  const [semesterFilter,setSemesterFilter]=useState("all");
  const [schedules,setSchedules]=useState({});
  const [selectedClass,setSelectedClass]=useState("");
  const [classTab,setClassTab]=useState({});
  const [publishedActivities,setPublishedActivities]=useState({});
  const [studentGrades,setStudentGrades]=useState({});
  const [leaderboards,setLeaderboards]=useState({});
  const [workspaceLoading,setWorkspaceLoading]=useState(false);

  const loadClasses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // Use the authenticated student profile supplied by the parent portal.
      // This avoids a browser-side students query that may be filtered by RLS.
      const studentRow = authenticatedStudent;
      if (!studentRow?.id) throw new Error("Your student profile could not be identified. Please sign out and sign in again.");
      setStudent(studentRow);

      const { data: enrollments, error: enrollmentError } = await supabase
        .from("classlist_enrollments")
        .select("id, teaching_subject_id, enrollment_status, section, year_level, enrolled_at")
        .eq("student_id", studentRow.id)
        .eq("enrollment_status", "enrolled")
        .order("enrolled_at", { ascending: false });
      if (enrollmentError) throw enrollmentError;

      const subjectIds = [...new Set((enrollments || []).map((row) => row.teaching_subject_id).filter(Boolean))];
      if (!subjectIds.length) {
        setClasses([]);
        return;
      }

      const { data: subjects, error: subjectError } = await supabase
        .from("teaching_subjects")
        .select("id, user_id, subject_code, subject_title, program, year_level, academic_year, semester, term, subjects!inner(is_active)")
        .in("id", subjectIds)
        .eq("subjects.is_active", true);
      if (subjectError) throw subjectError;

      const instructorIds = [...new Set((subjects || []).map((row) => row.user_id).filter(Boolean))];
      let instructors = [];
      if (instructorIds.length) {
        const { data, error: instructorError } = await supabase
          .from("teacher_profiles")
          .select("user_id, fullname, department")
          .in("user_id", instructorIds)
          .eq("is_active", true);
        if (instructorError) {
          console.warn("Unable to load instructor names:", instructorError.message);
        } else {
          instructors = data || [];
        }
      }

      const subjectMap = new Map((subjects || []).map((row) => [row.id, row]));
      const instructorMap = new Map(instructors.map((row) => [row.user_id, row]));
      const mapped=(enrollments || []).map((enrollment) => {
        const subject = subjectMap.get(enrollment.teaching_subject_id);
        if (!subject) return null;
        return {
          ...enrollment,
          subject,
          instructor: instructorMap.get(subject.user_id) || null,
        };
      }).filter(Boolean);
      const offeringIds=mapped.map(x=>x.subject.id);
      if(offeringIds.length){const {data:scheduleRows,error:scheduleError}=await supabase.from("teaching_schedules").select("id,teaching_subject_id,schedule_type,day_of_week,starts_at,ends_at,rooms(room_code,room_name)").in("teaching_subject_id",offeringIds).order("day_of_week").order("starts_at");if(scheduleError)throw scheduleError;const grouped={};(scheduleRows||[]).forEach(row=>(grouped[row.teaching_subject_id] ||= []).push(row));setSchedules(grouped);}else setSchedules({});
      setClasses(mapped);
      setSelectedClass(current=>mapped.some(x=>x.subject.id===current)?current:(mapped[0]?.subject.id||""));
    } catch (loadError) {
      setError(loadError.message || "Unable to load your enrolled classes.");
      setClasses([]);
    } finally {
      setLoading(false);
    }
  }, [authenticatedStudent]);

  useEffect(() => { loadClasses(); }, [loadClasses]);

  const openClassTab = async (offeringId, tab) => {
    setClassTab(v=>({...v,[offeringId]:tab}));
    if(tab==="classlist") return;
    setWorkspaceLoading(true); setError("");
    try {
      if(tab==="assessment" && !publishedActivities[offeringId]) {
        const {data,error:e}=await supabase.from("activity_projects").select("id,title,description,status,activity_type,due_at,activity_rubric_criteria(id,title,description,activity_rubric_levels(id,label,points,description,sort_order))").eq("teaching_subject_id",offeringId).eq("status","published").order("created_at",{ascending:false});
        if(e) throw e;
        const activityIds=(data||[]).map(x=>x.id);
        let grades=[];
        if(activityIds.length){const {data:g,error:ge}=await supabase.from("activity_assessment_grades").select("activity_id,score,max_score,status,feedback").in("activity_id",activityIds).eq("student_id",student?.id);if(ge)throw ge;grades=g||[];}
        setPublishedActivities(v=>({...v,[offeringId]:data||[]}));setStudentGrades(v=>({...v,[offeringId]:grades}));
      }
      if(tab==="leaderboard" && !leaderboards[offeringId]) {
        const {data,error:e}=await supabase.from("activity_assessment_grades").select("student_id,score,max_score,status,activity_projects!inner(teaching_subject_id,status)").eq("activity_projects.teaching_subject_id",offeringId).eq("activity_projects.status","published").eq("status","graded");
        if(e) throw e;
        const grouped=new Map();
        (data||[]).forEach(g=>{const row=grouped.get(g.student_id)||{student_id:g.student_id,earned:0,possible:0};row.earned+=Number(g.score)||0;row.possible+=Number(g.max_score)||0;grouped.set(g.student_id,row);});
        const rows=[...grouped.values()].map(x=>({...x,average:x.possible?x.earned/x.possible*100:0})).sort((a,b)=>b.average-a.average);
        const ids=rows.map(x=>x.student_id);
        let people=[];
        if(ids.length){const {data:p,error:pe}=await supabase.from("students").select("id,studentid,firstname,lastname,section").in("id",ids);if(pe)throw pe;people=p||[];}
        const peopleMap=new Map(people.map(x=>[x.id,x]));
        setLeaderboards(v=>({...v,[offeringId]:rows.map(x=>({...x,student:peopleMap.get(x.student_id)}))}));
      }
    } catch(e) { setError(e.message||"Unable to load class information."); }
    finally {setWorkspaceLoading(false);}
  };

  const name = [student?.firstname, student?.lastname].filter(Boolean).join(" ");
  const visibleClasses=classes.filter(item=>(yearFilter==="all"||(item.subject.academic_year||"")===yearFilter)&&(semesterFilter==="all"||(item.subject.semester||item.subject.term||"")===semesterFilter));
  const dayLabels=["","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

  return (
    <section className="student-class-page">
      <header className="student-class-header">
        <div>
          <p className="account-center-eyebrow">STUDENT WORKSPACE</p>
          <h1>My Classes</h1>
          <p>View your enrolled subjects and instructors.</p>
        </div>
        <button type="button" className="student-class-refresh" onClick={loadClasses} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {student && (
        <div className="student-class-summary">
          <div><span>Student</span><strong>{name || student.studentid}</strong></div>
          <div><span>Student ID</span><strong>{student.studentid || "—"}</strong></div>
          <div><span>Year &amp; Section</span><strong>{student.yearandsection || [student.year_level, student.section].filter(Boolean).join(" · ") || "—"}</strong></div>
          <div><span>Enrolled subjects</span><strong>{classes.length}</strong></div>
        </div>
      )}

      {error && <div className="student-class-alert" role="alert">{error}</div>}

      {loading ? (
        <div className="student-class-empty">Loading your enrolled classes…</div>
      ) : visibleClasses.length ? (
        <>
        <div className="student-class-filters"><label>Academic year<select value={yearFilter} onChange={e=>setYearFilter(e.target.value)}><option value="all">All academic years</option>{[...new Set(classes.map(x=>x.subject.academic_year).filter(Boolean))].map(v=><option key={v}>{v}</option>)}</select></label><label>Semester<select value={semesterFilter} onChange={e=>setSemesterFilter(e.target.value)}><option value="all">All semesters</option>{[...new Set(classes.map(x=>x.subject.semester||x.subject.term).filter(Boolean))].map(v=><option key={v}>{v}</option>)}</select></label></div>
        <div className="student-class-grid">
          {visibleClasses.map((item) => (
            <article className="student-class-card" key={item.id}>
              <div className="student-class-card-top">
                <span className="student-class-code">{item.subject.subject_code || "SUBJECT"}</span>
                <span className="student-class-status">Enrolled</span>
              </div>
              <h2>{item.subject.subject_title || "Untitled subject"}</h2>
              <p className="student-class-instructor">
                <span>Instructor</span>
                <strong>{instructorName(item.instructor)}</strong>
                {item.instructor?.department && <small>{item.instructor.department}</small>}
              </p>
              <div className="student-class-details">
                <span><small>Program</small><strong>{item.subject.program || student?.program || "—"}</strong></span>
                <span><small>Year level</small><strong>{item.subject.year_level || item.year_level || "—"}</strong></span>
                <span><small>Academic year</small><strong>{item.subject.academic_year || "—"}</strong></span>
                <span><small>Semester / Term</small><strong>{[item.subject.semester, item.subject.term].filter(Boolean).join(" · ") || "—"}</strong></span>
              </div>
              <div className="student-class-schedule"><strong>Class schedule</strong>{(schedules[item.subject.id]||[]).length?(schedules[item.subject.id]||[]).map(s=><span key={s.id}>{dayLabels[s.day_of_week]} · {s.starts_at.slice(0,5)}–{s.ends_at.slice(0,5)} · {s.schedule_type==="lab"?"Laboratory":s.schedule_type==="general"?"General":"Lecture"} · {s.rooms?.room_code||"Room TBD"}</span>):<small>Schedule not published yet.</small>}</div>
            </article>
          ))}
        </div>
        </>
      ) : (
        <div className="student-class-empty">
          <div className="student-class-empty-icon">CL</div>
          <h2>No enrolled classes yet</h2>
          <p>Your subjects will appear here after an administrator enrolls you in a class.</p>
        </div>
      )}
    </section>
  );
}
