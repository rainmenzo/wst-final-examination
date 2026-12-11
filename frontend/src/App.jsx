
import { useState } from 'react';
import './App.css';
import { supabase } from './lib/supabase';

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
    icon: '📘',
    required: 12,
  },
  {
    id: 'synthesizing',
    title: 'Synthesizing and Evaluating',
    description: '18 required questions',
    icon: '🧠',
    required: 18,
  },
];

function App() {
  const [studentId, setStudentId] = useState('');
  const [fullname, setFullname] = useState('');
  const [section, setSection] = useState('');

  const [error, setError] = useState('');
  const [verifiedStudent, setVerifiedStudent] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answeredIds, setAnsweredIds] = useState([]);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingAnswer, setIsSavingAnswer] = useState(false);

  const totalAnswered = answeredIds.length;

  const getQuestions = async (attemptToken) => {
    const { data, error } = await supabase.rpc(
      'get_exam_questions',
      { p_attempt_token: attemptToken }
    );

    if (error) throw error;

    const retrievedQuestions = Array.isArray(data)
      ? data
      : data?.questions ?? [];

    if (retrievedQuestions.length !== 30) {
      throw new Error(
        `Expected 30 questions, but retrieved ${retrievedQuestions.length}.`
      );
    }

    setQuestions(retrievedQuestions);
    return retrievedQuestions;
  };

  const handleVerification = async (e) => {
    e.preventDefault();

    setError('');
    setIsLoading(true);

    try {
      const { data, error } = await supabase.rpc(
        'verify_student',
        {
          p_student_id: studentId.trim(),
          p_fullname: fullname.trim(),
          p_section: section,
          p_exam_id: 1,
        }
      );

      if (error) throw error;
      if (!data?.ok) {
        throw new Error(data?.message || 'Student verification failed.');
      }

      const retrievedQuestions = await getQuestions(data.attempt_token);

      setVerifiedStudent({
        ...data.student,
        attempt_token: data.attempt_token,
      });

      setAnsweredIds([]);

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
        throw new Error(
          data?.message || 'Unable to resume examination.'
        );
      }

      await getQuestions(data.attempt_token);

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

  const openQuestion = (question) => {
    if (answeredIds.includes(question.id)) return;
    setActiveQuestion(question);
  };

  const handleAnswer = async (selectedAnswer) => {
    if (!activeQuestion || !verifiedStudent || isSavingAnswer) return;

    setIsSavingAnswer(true);
    setError('');

    try {
      const { data, error } = await supabase.rpc(
        'save_exam_answer',
        {
          p_attempt_token: verifiedStudent.attempt_token,
          p_question_id: activeQuestion.id,
          p_selected_answer: selectedAnswer,
        }
      );

      if (error) throw error;

      if (data?.ok === false) {
        throw new Error(data.message || 'Unable to save answer.');
      }

      setAnsweredIds((previous) => [
        ...previous,
        activeQuestion.id,
      ]);

      setActiveQuestion(null);
    } catch (err) {
      console.error('Answer saving error:', err);
      setError(err.message || 'Unable to save your answer.');
    } finally {
      setIsSavingAnswer(false);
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
          {categoryQuestions.filter((q) =>
            answeredIds.includes(q.id)
          ).length}/{category.required}
        </span>
      </div>

      <div className="question-grid">
        {categoryQuestions.map((question, index) => {
          const isAnswered = answeredIds.includes(question.id);

          return (
            <button
              key={question.id}
              type="button"
              className={`question-tile ${isAnswered ? 'answered' : ''}`}
              onClick={() => openQuestion(question)}
              disabled={isAnswered}
            >
              <span className="question-number">
                {index + 1}
              </span>
              <span className="question-status">
                {isAnswered ? '✓ Answered' : 'Open Question'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );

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
      </header>

      <main className="main-wrapper">
        {!verifiedStudent ? (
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
                {isLoading ? 'Verifying...' : 'Verify & Start Examination →'}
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
              <p>Unlocks after completing all 30 multiple-choice questions.</p>
            </div>
          </section>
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

            {totalAnswered === 30 && (
              <section className="completion-card">
                <h2>All Multiple Choice Questions Completed!</h2>
                <p>Your next stage is the PHP Code Challenge.</p>
                <button
                  className="primary-button"
                  onClick={() =>
                    alert('Next step: PHP Code Challenge interface.')
                  }
                >
                  Proceed to Code Challenge →
                </button>
              </section>
            )}
          </>
        )}
      </main>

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
                <h3>
                  Question {activeQuestion.question_order}
                </h3>
              </div>
              <span className="locked-label">🔒 Locked Question</span>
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
                Answered <strong>{totalAnswered}</strong> of 30 required
                questions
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
