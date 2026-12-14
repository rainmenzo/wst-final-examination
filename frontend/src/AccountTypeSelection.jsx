import "./AccountTypeSelection.css";

export default function AccountTypeSelection({ onSelect }) {
  return (
    <main className="account-selection-page">
      <section className="account-selection-card">
        <div className="account-selection-logo">&lt;/&gt;</div>
        <p className="account-selection-eyebrow">WEB SYSTEMS AND TECHNOLOGY</p>
        <h1>Welcome to WST</h1>
        <p className="account-selection-description">
          Choose your account type to continue.
        </p>

        <div className="account-selection-options">
          <button type="button" onClick={() => onSelect("admin")}>
            <span className="account-option-icon">🛡️</span>
            <span className="account-option-copy">
              <strong>Administrator</strong>
              <small>Manage instructors, subjects, classes, and system settings.</small>
            </span>
            <span className="account-option-arrow">→</span>
          </button>

          <button type="button" onClick={() => onSelect("instructor")}>
            <span className="account-option-icon">👩‍🏫</span>
            <span className="account-option-copy">
              <strong>Instructor</strong>
              <small>Manage your assigned subjects, classlists, and assessments.</small>
            </span>
            <span className="account-option-arrow">→</span>
          </button>

          <button type="button" onClick={() => onSelect("student")}>
            <span className="account-option-icon">🎓</span>
            <span className="account-option-copy">
              <strong>Student</strong>
              <small>Take your examination or view published results.</small>
            </span>
            <span className="account-option-arrow">→</span>
          </button>
        </div>
        <p className="account-selection-footer">WST · Learning Management System</p>
      </section>
    </main>
  );
}
