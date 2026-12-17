import "./AccountTypeSelection.css";

function RoleIcon({ type }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: "false",
  };

  if (type === "admin") {
    return <svg {...common}><path d="M12 3 19 6v5c0 4.7-3 8-7 10-4-2-7-5.3-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></svg>;
  }
  if (type === "instructor") {
    return <svg {...common}><path d="m3 9 9-5 9 5-9 5-9-5Z" /><path d="M7 11v5c3.2 2.5 6.8 2.5 10 0v-5" /><path d="M21 9v6" /></svg>;
  }
  return <svg {...common}><path d="M3 10 12 5l9 5-9 5-9-5Z" /><path d="M7 12v5c3.2 2.4 6.8 2.4 10 0v-5" /><path d="M21 10v6" /></svg>;
}

function ArrowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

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
            <span className="account-option-icon"><RoleIcon type="admin" /></span>
            <span className="account-option-copy">
              <strong>Administrator</strong>
              <small>Manage instructors, subjects, classes, and system settings.</small>
            </span>
            <span className="account-option-arrow"><ArrowIcon /></span>
          </button>

          <button type="button" onClick={() => onSelect("instructor")}>
            <span className="account-option-icon"><RoleIcon type="instructor" /></span>
            <span className="account-option-copy">
              <strong>Instructor</strong>
              <small>Manage your assigned subjects, classlists, and assessments.</small>
            </span>
            <span className="account-option-arrow"><ArrowIcon /></span>
          </button>

          <button type="button" onClick={() => onSelect("student")}>
            <span className="account-option-icon"><RoleIcon type="student" /></span>
            <span className="account-option-copy">
              <strong>Student</strong>
              <small>Take your examination or view published results.</small>
            </span>
            <span className="account-option-arrow"><ArrowIcon /></span>
          </button>
        </div>
        <p className="account-selection-footer">WST · Learning Management System</p>
      </section>
    </main>
  );
}
