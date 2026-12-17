
import { useEffect, useRef, useState } from 'react';
import './App.css';
import { supabase } from './lib/supabase';
import StaffPortal from './StaffPortal';
import AccountTypeSelection from './AccountTypeSelection';
import AppSidebar from './AppSidebar';
import AccountCenter from './AccountCenter';


const sections = [
  'MB BSIT 1-A',
  'MB BSIT 1-B',
  'MB BSIT 1-C',
  'MB BSIT 1-D',
  'MB BSIT 1-E',
  'MB BSIT 2-D',
];

const categories = [
  {
    id: 'remembering',
    title: 'Remembering and Understanding',
    description: '12 required questions',
    icon: 'book',
    required: 12,
  },
  {
    id: 'synthesizing',
    title: 'Synthesizing and Evaluating',
    description: '18 required questions',
    icon: 'brain',
    required: 18,
  },
];

const resultValue = (data, ...keys) => {
  for (const key of keys) {
    if (data?.[key] !== undefined && data?.[key] !== null) {
      return data[key];
    }
  }
  return null;
};

const formatDate = (value) => {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('en-PH', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
};

function App() {
  const [selectedAccountType, setSelectedAccountType] = useState(null);

  const [portalMode, setPortalMode] = useState('exam');

  const [studentId, setStudentId] = useState('');
  const [fullname, setFullname] = useState('');
  const [section, setSection] = useState('');

  const [error, setError] = useState('');
  const [verifiedStudent, setVerifiedStudent] = useState(null);
  const [studentPage, setStudentPage] = useState('exam');
  const [questions, setQuestions] = useState([]);
  const [answeredIds, setAnsweredIds] = useState([]);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingAnswer, setIsSavingAnswer] = useState(false);

  const [phpCode, setPhpCode] = useState(
    () => sessionStorage.getItem('wst_php_code') || ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionDone, setSubmissionDone] = useState(false);

  // Published result portal state.
  const [resultStudentId, setResultStudentId] = useState('');
  const [resultFullname, setResultFullname] = useState('');
  const [resultSection, setResultSection] = useState('');
  const [resultPin, setResultPin] = useState('');
  const [publishedResult, setPublishedResult] = useState(null);
  const [resultError, setResultError] = useState('');
  const [checkingResult, setCheckingResult] = useState(false);

  const restoreStarted = useRef(false);
  const totalAnswered = answeredIds.length;

  const saveStudentSession = (student) => {
    sessionStorage.setItem(
      'wst_exam_student',
      JSON.stringify({
        studentId: student.studentId,
        fullname: student.fullname,
        section: student.section,
      })
    );
  };

  const getQuestions = async (attemptToken) => {
    const { data, error } = await supabase.rpc('get_exam_questions', {
      p_attempt_token: attemptToken,
    });

    if (error) throw error;

    const retrievedQuestions = Array.isArray(data)
      ? data
      : data?.questions ?? [];

    if (retrievedQuestions.length !== 30) {
      throw new Error(
        `Expected 30 questions, but retrieved ${retrievedQuestions.length}.`
      );
    }

    const {
      data: savedAnswers,
      error: savedAnswersError,
    } = await supabase.rpc('get_saved_exam_answers', {
      p_attempt_token: attemptToken,
    });

    if (savedAnswersError) throw savedAnswersError;

    const restoredIds = (savedAnswers || []).map((answer) =>
      Number(answer.question_id)
    );

    setQuestions(retrievedQuestions);
    setAnsweredIds(restoredIds);

    console.log('Questions loaded:', retrievedQuestions.length);
    console.log('Previously answered:', restoredIds.length);

    return retrievedQuestions;
  };

  // Restore an in-progress attempt automatically after a page refresh.
  useEffect(() => {
    if (selectedAccountType !== 'student' || restoreStarted.current) return;
    restoreStarted.current = true;

    const restoreExam = async () => {
      const savedStudent = sessionStorage.getItem('wst_exam_student');
      if (!savedStudent) return;

      try {
        const student = JSON.parse(savedStudent);

        if (!student.studentId || !student.fullname || !student.section) {
          throw new Error('Saved student information is incomplete.');
        }

        setIsLoading(true);
        setError('');
        setStudentId(student.studentId);
        setFullname(student.fullname);
        setSection(student.section);

        const { data, error } = await supabase.rpc(
          'resume_student_attempt',
          {
            p_student_id: student.studentId,
            p_fullname: student.fullname,
            p_section: student.section,
            p_exam_id: 1,
          }
        );

        if (error) throw error;
        if (!data?.ok) {
          throw new Error(data?.message || 'Unable to restore examination.');
        }

        await getQuestions(data.attempt_token);

        setVerifiedStudent({
          ...data.student,
          attempt_token: data.attempt_token,
        });

        console.log('Examination automatically restored.');
      } catch (err) {
        console.error('Automatic restoration error:', err);
        setError(err.message || 'Unable to restore your examination.');
      } finally {
        setIsLoading(false);
      }
    };

    restoreExam();
  }, [selectedAccountType]);

  // Verify student and start a new examination.
  const handleVerification = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const { data, error } = await supabase.rpc('verify_student', {
        p_student_id: studentId.trim(),
        p_fullname: fullname.trim(),
        p_section: section,
        p_exam_id: 1,
      });

      if (error) throw error;
      if (!data?.ok) {
        throw new Error(data?.message || 'Student verification failed.');
      }

      await getQuestions(data.attempt_token);

      saveStudentSession({
        studentId: studentId.trim(),
        fullname: fullname.trim(),
        section,
      });

      setVerifiedStudent({
        ...data.student,
        attempt_token: data.attempt_token,
      });

      alert(
        `Welcome, ${data.student.fullname}!\nYour examination is ready.`
      );
    } catch (err) {
      console.error('Verification error:', err);
      setError(err.message || 'Unable to initialize examination.');
    } finally {
      setIsLoading(false);
    }
  };

  // Resume an existing examination.
  const handleResumeAttempt = async (e) => {
    e.preventDefault();

    setError('');
    setIsLoading(true);
    setVerifiedStudent(null);
    setQuestions([]);
    setAnsweredIds([]);
    setActiveQuestion(null);

    try {
      const { data, error } = await supabase.rpc(
        'resume_student_attempt',
        {
          p_student_id: studentId.trim(),
          p_fullname: fullname.trim(),
          p_section: section,
          p_exam_id: 1,
        }
      );

      if (error) throw error;
      if (!data?.ok) {
        throw new Error(data?.message || 'Unable to resume examination.');
      }

      await getQuestions(data.attempt_token);

      saveStudentSession({
        studentId: studentId.trim(),
        fullname: fullname.trim(),
        section,
      });

      setVerifiedStudent({
        ...data.student,
        attempt_token: data.attempt_token,
      });

      alert(
        `Welcome back, ${data.student.fullname}!\nYour examination has been resumed.`
      );
    } catch (err) {
      console.error('Resume error:', err);
      setError(err.message || 'Unable to resume examination.');
    } finally {
      setIsLoading(false);
    }
  };

  // Verify identity and PIN for a published examination result.
  const handleCheckResult = async (e) => {
    e.preventDefault();

    setResultError('');
    setPublishedResult(null);

    if (!/^\d{6}$/.test(resultPin)) {
      setResultError('Please enter your six-digit result PIN.');
      return;
    }

    setCheckingResult(true);

    try {
      const { data, error } = await supabase.rpc(
        'verify_published_exam_result',
        {
          p_student_id: resultStudentId.trim(),
          p_fullname: resultFullname.trim(),
          p_section: resultSection,
          p_pin: resultPin,
          p_exam_id: 1,
        }
      );

      if (error) throw error;

      if (!data || data.ok !== true) {
        throw new Error(
          data?.message ||
          'Unable to verify your result. Check your information and PIN.'
        );
      }

      // Some RPC implementations return the result in a nested object.
      const record =
        data.result ||
        data.record ||
        data.student_result ||
        data;

      setPublishedResult(record);
    } catch (err) {
      console.error('Published result verification error:', err);
      setResultError(
        err.message || 'Unable to retrieve your published result.'
      );
    } finally {
      setCheckingResult(false);
    }
  };

  const handleAnswer = async (selectedAnswer) => {
    if (!activeQuestion || !verifiedStudent || isSavingAnswer) return;

    setIsSavingAnswer(true);
    setError('');

    try {
      const { data, error } = await supabase.rpc('save_exam_answer', {
        p_attempt_token: verifiedStudent.attempt_token,
        p_question_id: activeQuestion.id,
        p_selected_answer: selectedAnswer,
      });

      if (error) throw error;
      if (data?.ok === false) {
        throw new Error(data.message || 'Unable to save answer.');
      }

      setAnsweredIds((previous) => [
        ...previous,
        Number(activeQuestion.id),
      ]);
      setActiveQuestion(null);
    } catch (err) {
      console.error('Answer saving error:', err);
      setError(err.message || 'Unable to save your answer.');
    } finally {
      setIsSavingAnswer(false);
    }
  };

  const handleCodeSubmission = async () => {
    if (!verifiedStudent || isSubmitting) return;

    if (totalAnswered !== 30) {
      setError('Please complete all 30 multiple-choice questions first.');
      return;
    }

    if (!phpCode.trim()) {
      setError('Please enter your PHP solution before submitting.');
      return;
    }

    if (!/function\s+adjustFanSpeed\s*\(/i.test(phpCode)) {
      setError('Your code must contain the adjustFanSpeed() function.');
      return;
    }

    const confirmed = window.confirm(
      'Are you sure you want to submit your final examination? This action cannot be undone.'
    );

    if (!confirmed) return;

    setIsSubmitting(true);
    setError('');

    try {
      const { data, error } = await supabase.rpc('submit_exam', {
        p_attempt_token: verifiedStudent.attempt_token,
        p_source_code: phpCode,
      });

      if (error) throw error;
      if (data?.ok === false) {
        throw new Error(data.message || 'Submission failed.');
      }

      sessionStorage.removeItem('wst_exam_student');
      sessionStorage.removeItem('wst_php_code');

      setSubmissionDone(true);
    } catch (err) {
      console.error('Submission error:', err);
      setError(err.message || 'Unable to submit examination.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const rememberingQuestions = questions.filter(
    (q) => q.category === 'remembering'
  );

  const synthesizingQuestions = questions.filter(
    (q) => q.category === 'synthesizing'
  );

  const renderCategory = (category, categoryQuestions) => (
    <section className="category-column" key={category.id}>
      <div className="category-heading">
        <span className="category-icon">{category.icon}</span>
        <div>
          <h3>{category.title}</h3>
          <p>{category.description}</p>
        </div>
        <span className="category-count">
          {
            categoryQuestions.filter((q) =>
              answeredIds.includes(Number(q.id))
            ).length
          }/{category.required}
        </span>
      </div>

      <div className="question-grid">
        {categoryQuestions.map((question, index) => {
          const isAnswered = answeredIds.includes(Number(question.id));

          return (
            <button
              key={question.id}
              type="button"
              className={`question-tile ${isAnswered ? 'answered' : ''}`}
              onClick={() => {
                if (!isAnswered) setActiveQuestion(question);
              }}
              disabled={isAnswered}
            >
              <span className="question-number">{index + 1}</span>
              <span className="question-status">
                {isAnswered ? '✓ Answered' : 'Open Question'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );

  // Normalize score fields from the published-result RPC.
  const resultStudentName = resultValue(
    publishedResult,
    'fullname',
    'student_name',
    'name'
  ) || resultFullname;

  const resultStudentNumber = resultValue(
    publishedResult,
    'student_id',
    'studentid'
  ) || resultStudentId;

  const resultStudentSection = resultValue(
    publishedResult,
    'yearandsection',
    'section'
  ) || resultSection;

  const mcScore = Number(
    resultValue(publishedResult, 'mc_score', 'multiple_choice_score') ?? 0
  );

  const codeScore = Number(
    resultValue(publishedResult, 'code_score', 'php_score') ?? 0
  );

  const totalScore = Number(
    resultValue(publishedResult, 'total_score', 'score', 'final_score')
      ?? mcScore + codeScore
  );

  const maximumScore = Number(
    resultValue(publishedResult, 'max_score', 'maximum_score') ?? 60
  );

  const isPassed =
    resultValue(publishedResult, 'passed', 'is_passed') ??
    totalScore >= 30;

  const submittedAt = resultValue(
    publishedResult,
    'submitted_at',
    'exam_date',
    'created_at'
  );

  const publishedAt = resultValue(
    publishedResult,
    'published_at',
    'publication_date'
  );

  if (!selectedAccountType) {
    return <AccountTypeSelection onSelect={setSelectedAccountType} />;
  }

  if (selectedAccountType === 'admin' || selectedAccountType === 'instructor') {
    return (
      <StaffPortal
        expectedRole={selectedAccountType}
        onBackToExam={() => setSelectedAccountType(null)}
      />
    );
  }

  return (
    <div className="exam-app">
      <header className="exam-header">
        <div className="brand">
          <div className="brand-logo">&lt;/&gt;</div>
          <div>
            <span className="brand-subtitle">
              Web Systems and Technology
            </span>
            <h1>Final Examination</h1>
          </div>
        </div>

        {verifiedStudent && (
          <div className="student-hud">
            <div>
              <strong>{verifiedStudent.fullname}</strong>
              <small>
                {verifiedStudent.student_id} · {verifiedStudent.yearandsection}
              </small>
            </div>
            <div className="progress-box">
              <small>MC Progress</small>
              <strong>{totalAnswered} / 30</strong>
            </div>
          </div>
        )}

        <button
          type="button"
          className="teacher-portal-button"
          onClick={() => setSelectedAccountType(null)}
        >
          <span aria-hidden="true">←</span>
          Change Portal
        </button>
      </header>

      {verifiedStudent && (
        <div className="wst-portal-layout student-portal-layout">
          <AppSidebar role="Student" active={studentPage} onNavigate={(page) => { setStudentPage(page); setError(''); }} items={[{ id: "exam", label: "My Examination", icon: "overview" }]} />
          <div className="wst-portal-main">
            {studentPage === "profile" || studentPage === "settings" ? (
              <section className="account-center">
                <div className="account-center-heading"><div><p className="account-center-eyebrow">STUDENT ACCOUNT</p><h1>{studentPage === "profile" ? "Profile" : "Settings"}</h1><p>{studentPage === "profile" ? "Your verified examination identity." : "Choose your examination display preference."}</p></div><button type="button" className="account-center-back" onClick={() => setStudentPage("exam")}>Back to examination</button></div>
                {studentPage === "profile" ? (
                  <div className="account-center-grid">
                    <article className="account-center-card">
                      <h2>Student information</h2>
                      <div className="account-avatar-wrap"><div className="account-avatar account-avatar-fallback">{(verifiedStudent.fullname || 'Student').split(/\\s+/).map((part) => part[0]).slice(0,2).join('').toUpperCase()}</div><div><strong>{verifiedStudent.fullname}</strong><span>{verifiedStudent.student_id}</span><small>{verifiedStudent.yearandsection}</small></div></div>
                      <p className="account-helper">Your profile is linked to the verified student record. Profile-photo changes are not enabled through exam verification alone.</p>
                    </article>
                  </div>
                ) : (
                  <div className="account-center-grid">
                    <article className="account-center-card">
                      <h2>Appearance</h2><p>Choose the display theme for your examination workspace.</p>
                      <div className="account-theme-options">
                        <button type="button" onClick={() => { document.documentElement.dataset.theme = "light"; document.documentElement.style.colorScheme = "light"; try { localStorage.setItem("wst-theme", "light"); } catch {} }}><span className="theme-preview light-preview" />Light mode</button>
                        <button type="button" onClick={() => { document.documentElement.dataset.theme = "dark"; document.documentElement.style.colorScheme = "dark"; try { localStorage.setItem("wst-theme", "dark"); } catch {} }}><span className="theme-preview dark-preview" />Dark mode</button>
                      </div>
                    </article>
                  </div>
                )}
              </section>
            ) : null}
      <main className="main-wrapper" style={verifiedStudent && studentPage !== "exam" ? { display: "none" } : undefined}>
        {!verifiedStudent ? (
          <>
            <div className="student-portal-tabs">
              <button
                type="button"
                className={portalMode === 'exam' ? 'active' : ''}
                onClick={() => {
                  setPortalMode('exam');
                  setError('');
                }}
              >
                Take Examination
              </button>

              <button
                type="button"
                className={portalMode === 'result' ? 'active' : ''}
                onClick={() => {
                  setPortalMode('result');
                  setError('');
                  setResultError('');
                }}
              >
                View Published Result
              </button>
            </div>

            {portalMode === 'exam' ? (
              <section className="verification-card">
                <span className="pill-badge">
                  Official Assessment · Database Verification Required
                </span>

                <h2>Web Systems and Technology - Final Examination</h2>

                <p className="description">
                  Enter your Student ID Number, Full Name, and Section
                  to verify your examination record.
                </p>

                <form onSubmit={handleVerification}>
                  <div className="form-row">
                    <div>
                      <label htmlFor="studentId">Student ID Number</label>
                      <input
                        id="studentId"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="Enter your Student ID"
                        required
                        disabled={isLoading}
                      />
                    </div>

                    <div>
                      <label htmlFor="section">Section</label>
                      <select
                        id="section"
                        value={section}
                        onChange={(e) => setSection(e.target.value)}
                        required
                        disabled={isLoading}
                      >
                        <option value="">Select your section</option>
                        {sections.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <label htmlFor="fullname">Full Name</label>
                  <input
                    id="fullname"
                    value={fullname}
                    onChange={(e) => setFullname(e.target.value)}
                    placeholder="Enter your complete name"
                    required
                    disabled={isLoading}
                  />

                  {error && <p className="error-message">{error}</p>}

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={isLoading}
                  >
                    {isLoading
                      ? 'Verifying...'
                      : 'Verify & Start Examination →'}
                  </button>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={handleResumeAttempt}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Please wait...' : 'Resume Examination'}
                  </button>
                </form>

                <div className="exam-notice">
                  <strong>Stage 1: Multiple Choice</strong>
                  <p>12 Remembering + 18 Synthesizing = 30 questions</p>
                  <hr />
                  <strong>Stage 2: PHP Code Challenge — 30 Points</strong>
                  <p>
                    Unlocks after completing all 30 multiple-choice questions.
                  </p>
                </div>
              </section>
            ) : (
              <section className="verification-card result-verification-card">
                <span className="pill-badge">
                  Secure Result Access · PIN Verification Required
                </span>

                <h2>View Your Examination Result</h2>

                <p className="description">
                  Enter the same student information used during your
                  examination and the six-digit PIN provided by your
                  instructor.
                </p>

                {!publishedResult ? (
                  <form onSubmit={handleCheckResult}>
                    <label htmlFor="resultStudentId">
                      Student ID Number
                    </label>
                    <input
                      id="resultStudentId"
                      value={resultStudentId}
                      onChange={(e) => setResultStudentId(e.target.value)}
                      placeholder="Enter your Student ID"
                      autoComplete="username"
                      required
                      disabled={checkingResult}
                    />

                    <label htmlFor="resultFullname">Full Name</label>
                    <input
                      id="resultFullname"
                      value={resultFullname}
                      onChange={(e) => setResultFullname(e.target.value)}
                      placeholder="Enter your complete name"
                      required
                      disabled={checkingResult}
                    />

                    <label htmlFor="resultSection">Section</label>
                    <select
                      id="resultSection"
                      value={resultSection}
                      onChange={(e) => setResultSection(e.target.value)}
                      required
                      disabled={checkingResult}
                    >
                      <option value="">Select your section</option>
                      {sections.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>

                    <label htmlFor="resultPin">Six-Digit Result PIN</label>
                    <input
                      id="resultPin"
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      minLength={6}
                      value={resultPin}
                      onChange={(e) =>
                        setResultPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="Enter your 6-digit PIN"
                      autoComplete="one-time-code"
                      required
                      disabled={checkingResult}
                    />

                    {resultError && (
                      <p className="error-message">{resultError}</p>
                    )}

                    <button
                      type="submit"
                      className="primary-button"
                      disabled={checkingResult}
                    >
                      {checkingResult
                        ? 'Verifying result...'
                        : 'Verify PIN & View Result →'}
                    </button>
                  </form>
                ) : (
                  <div className="published-result">
                    <div className="result-card-heading">
                      <span className="result-institution">
                        OCCIDENTAL MINDORO STATE UNIVERSITY
                      </span>
                      <span className="result-department">
                        Department of Information Technology
                      </span>
                      <h3>Student Examination Record</h3>
                      <p>Web Systems and Technology · Final Examination</p>
                    </div>

                    <div className="result-student-details">
                      <div>
                        <span>Student Name</span>
                        <strong>{resultStudentName}</strong>
                      </div>
                      <div>
                        <span>Student ID</span>
                        <strong>{resultStudentNumber}</strong>
                      </div>
                      <div>
                        <span>Section</span>
                        <strong>{resultStudentSection}</strong>
                      </div>
                    </div>

                    <div className="result-total">
                      <span>Final Examination Score</span>
                      <strong>
                        {totalScore}
                        <small> / {maximumScore}</small>
                      </strong>
                      <span className={`result-remark ${isPassed ? 'passed' : 'failed'}`}>
                        {isPassed ? 'PASSED' : 'FAILED'}
                      </span>
                    </div>

                    <div className="result-breakdown">
                      <div>
                        <span>Multiple Choice</span>
                        <strong>{mcScore} / 30</strong>
                      </div>
                      <div>
                        <span>PHP Code Challenge</span>
                        <strong>{codeScore} / 30</strong>
                      </div>
                    </div>

                    <div className="result-dates">
                      <p>
                        <span>Examination Date</span>
                        <strong>{formatDate(submittedAt)}</strong>
                      </p>
                      <p>
                        <span>Publication Date</span>
                        <strong>{formatDate(publishedAt)}</strong>
                      </p>
                    </div>

                    <p className="result-confidential-note">
                      This is an official examination record. Keep a copy
                      for your reference.
                    </p>

                    <div className="result-actions">
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => window.print()}
                      >
                        Print / Save as PDF
                      </button>

                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          setPublishedResult(null);
                          setResultPin('');
                          setResultError('');
                        }}
                      >
                        Check Another Result
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}
          </>
        ) : (
          <>
            <section className="board-banner">
              <div>
                <span className="stage-label">
                  STAGE 1 OF 2 · MULTIPLE CHOICE
                </span>
                <h2>Select Questions Across Categories</h2>
                <p>
                  Answer all 30 required questions to proceed to
                  the PHP Code Challenge.
                </p>
              </div>

              <div className="remaining-box">
                <small>Remaining MC</small>
                <strong>{30 - totalAnswered} Items</strong>
              </div>
            </section>

            {error && <p className="error-message">{error}</p>}

            <div className="categories-board">
              {renderCategory(categories[0], rememberingQuestions)}
              {renderCategory(categories[1], synthesizingQuestions)}
            </div>

            {totalAnswered === 30 && !submissionDone && (
              <section className="coding-challenge">
                <div className="coding-header">
                  <span className="stage-label">
                    STAGE 2 OF 2 · PHP CODE CHALLENGE
                  </span>
                  <h2>Automatic Electric Fan Speed Controller</h2>
                  <p>
                    Implement the <strong>adjustFanSpeed()</strong> PHP
                    function using comparison and logical operators.
                  </p>
                </div>

                <div className="challenge-instructions">
                  <h3>Task Instructions</h3>
                  <p>
                    Create a PHP function named <code>adjustFanSpeed()</code>
                    that reads the room temperature submitted through an
                    HTML form input named <code>roomTemp</code>.
                  </p>
                  <p>
                    Convert the input into a numeric value (float or int)
                    and evaluate the temperature using comparison and
                    logical operators.
                  </p>

                  <h3>Temperature Conditions</h3>
                  <div className="temperature-table-wrapper">
                    <table className="temperature-table">
                      <thead>
                        <tr>
                          <th>Room Temperature</th>
                          <th>Fan Speed</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>Below 20°C</td>
                          <td><span className="speed-badge off">OFF</span></td>
                        </tr>
                        <tr>
                          <td>20°C – 24°C</td>
                          <td><span className="speed-badge low">LOW</span></td>
                        </tr>
                        <tr>
                          <td>Above 24°C – 29°C</td>
                          <td><span className="speed-badge medium">MEDIUM</span></td>
                        </tr>
                        <tr>
                          <td>Above 29°C</td>
                          <td><span className="speed-badge high">HIGH</span></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <h3>Required PHP Concepts</h3>
                  <ul>
                    <li>Function declaration</li>
                    <li>HTML form input using POST</li>
                    <li>Numeric conversion using float or int</li>
                    <li>Comparison operators</li>
                    <li>Logical operators</li>
                    <li>Conditional statements</li>
                  </ul>

                  <div className="grading-notice">
                    <strong>Maximum Score: 30 Points</strong>
                    <p>
                      Your submitted PHP source code will be evaluated
                      by your instructor using the examination rubric.
                    </p>
                  </div>
                </div>

                <div className="code-editor-section">
                  <div className="editor-heading">
                    <div>
                      <span className="editor-dot"></span>
                      <strong>solution.php</strong>
                    </div>
                    <span className="editor-language">PHP</span>
                  </div>

                  <textarea
                    className="php-code-editor"
                    value={phpCode}
                    onChange={(e) => {
                      setPhpCode(e.target.value);
                      sessionStorage.setItem('wst_php_code', e.target.value);
                    }}
                    placeholder={`<?php

function adjustFanSpeed() {
    // Write your solution here.
}

?>`}
                    spellCheck={false}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    disabled={isSubmitting}
                  />

                  <div className="editor-footer">
                    <span>{phpCode.length} characters</span>
                    <span>PHP Source Code</span>
                  </div>
                </div>

                {error && <p className="error-message">{error}</p>}

                <button
                  type="button"
                  className="primary-button submit-code-button"
                  onClick={handleCodeSubmission}
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? 'Submitting Examination...'
                    : 'Submit Final Examination →'}
                </button>

                <p className="submission-warning">
                  ⚠️ Review your solution before submitting. Your submission is final.
                </p>
              </section>
            )}

            {submissionDone && (
              <section className="completion-card submission-success">
                <div className="success-icon">✓</div>
                <span className="stage-label">EXAMINATION COMPLETED</span>
                <h2>Successfully Submitted!</h2>
                <p>
                  Your multiple-choice answers and PHP Code Challenge
                  have been submitted successfully.
                </p>
                <div className="submission-status">
                  <span>Multiple Choice</span>
                  <strong>Completed</strong>
                  <span>PHP Code Challenge</span>
                  <strong>Awaiting Evaluation</strong>
                </div>
                <p>Thank you for completing your examination.</p>
              </section>
            )}
          </>
        )}
      </main>
          </div>
        </div>
      )}

      {activeQuestion && (
        <div className="modal-backdrop">
          <section className="question-modal" role="dialog" aria-modal="true">
            <header className="modal-header">
              <div>
                <span className="stage-label">
                  {activeQuestion.label ||
                    (activeQuestion.category === 'remembering'
                      ? 'Remembering and Understanding'
                      : 'Synthesizing and Evaluating')}
                </span>
                <h3>Question {activeQuestion.question_order}</h3>
              </div>
              <span className="locked-label"><span aria-hidden="true">◈</span> Locked Question</span>
            </header>

            <div className="modal-content">
              <p className="question-text">
                {activeQuestion.question_text}
              </p>

              {activeQuestion.code_snippet && (
                <pre className="question-code">
                  {activeQuestion.code_snippet}
                </pre>
              )}

              <div className="choices-list">
                {(activeQuestion.choices || []).map((choice, index) => (
                  <button
                    type="button"
                    className="choice-button"
                    key={`${activeQuestion.id}-${index}`}
                    onClick={() => handleAnswer(choice)}
                    disabled={isSavingAnswer}
                  >
                    <span className="choice-letter">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span>{choice}</span>
                  </button>
                ))}
              </div>

              {isSavingAnswer && (
                <p className="saving-message">Saving your answer...</p>
              )}
            </div>

            <footer className="modal-footer">
              <span>
                Answered <strong>{totalAnswered}</strong> of 30 required questions
              </span>
              <span>Mandatory response required</span>
            </footer>
          </section>
        </div>
      )}

      <footer className="exam-footer">
        Web Systems and Technology · Final Examination
      </footer>
    </div>
  );
}

export default App;
