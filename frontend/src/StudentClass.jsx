import { useCallback, useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import "./StudentClass.css";

const instructorName = (profile) => profile?.fullname || profile?.name || "Instructor not listed";

export default function StudentClass({ onOpenExam }) {
  const [classes, setClasses] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadClasses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error("Your student session has expired. Please sign in again.");

      const { data: studentRow, error: studentError } = await supabase
        .from("students")
        .select("id, studentid, firstname, lastname, year_level, section, yearandsection")
        .eq("auth_user_id", authData.user.id)
        .single();
      if (studentError) throw studentError;
      setStudent(studentRow);

      const { data: enrollments, error: enrollmentError } = await supabase
        .from("classlist_enrollments")
        .select("id, teaching_subject_id, enrollment_status, academic_year, semester, term, section, year_level")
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
        .select("id, user_id, subject_code, subject_title, program, year_level, academic_year, semester, term")
        .in("id", subjectIds);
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
      setClasses((enrollments || []).map((enrollment) => {
        const subject = subjectMap.get(enrollment.teaching_subject_id);
        if (!subject) return null;
        return {
          ...enrollment,
          subject,
          instructor: instructorMap.get(subject.user_id) || null,
        };
      }).filter(Boolean));
    } catch (loadError) {
      setError(loadError.message || "Unable to load your enrolled classes.");
      setClasses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadClasses(); }, [loadClasses]);

  const name = [student?.firstname, student?.lastname].filter(Boolean).join(" ");

  return (
    <section className="student-class-page">
      <header className="student-class-header">
        <div>
          <p className="account-center-eyebrow">STUDENT WORKSPACE</p>
          <h1>My Classes</h1>
          <p>View your enrolled subjects, instructors, and examination access.</p>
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
      ) : classes.length ? (
        <div className="student-class-grid">
          {classes.map((item) => (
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
                <span><small>Academic year</small><strong>{item.subject.academic_year || item.academic_year || "—"}</strong></span>
                <span><small>Semester / Term</small><strong>{[item.subject.semester || item.semester, item.subject.term || item.term].filter(Boolean).join(" · ") || "—"}</strong></span>
              </div>
              <div className="student-class-exam">
                <div><strong>WST Final Examination</strong><small>Open the examination workspace for your class.</small></div>
                <button type="button" onClick={onOpenExam}>Open examination →</button>
              </div>
            </article>
          ))}
        </div>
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
