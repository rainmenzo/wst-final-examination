from pathlib import Path

app_path = Path('src/App.jsx')
css_path = Path('src/App.css')

if not app_path.exists():
    raise FileNotFoundError('Run this script from your frontend folder; src/App.jsx was not found.')

app = app_path.read_text(encoding='utf-8')

if 'if (showTeacherDashboard) {' not in app:
    anchor = '  return (\n    <div className="exam-app">'
    route = '''  if (showTeacherDashboard) {
    return (
      <TeacherDashboard
        onBackToExam={() => setShowTeacherDashboard(false)}
      />
    );
  }

'''
    if anchor not in app:
        raise RuntimeError('Could not locate the main App return. No changes written.')
    app = app.replace(anchor, route + anchor, 1)

if 'className="teacher-portal-button"' not in app:
    anchor = '        )}\n      </header>'
    button = '''        )}

        <button
          type="button"
          className="teacher-portal-button"
          onClick={() => setShowTeacherDashboard(true)}
        >
          <span aria-hidden="true">👨‍🏫</span>
          Teacher Portal
        </button>
      </header>'''
    if anchor not in app:
        raise RuntimeError('Could not locate the exam header. No changes written.')
    app = app.replace(anchor, button, 1)

app_path.write_text(app, encoding='utf-8')

css = '''
/* Teacher Portal entry button */
.teacher-portal-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border: 1px solid #6366f1;
  border-radius: 10px;
  background: rgba(99, 102, 241, 0.12);
  color: #c7d2fe;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
  white-space: nowrap;
}
.teacher-portal-button:hover {
  background: #4f46e5;
  color: #fff;
  transform: translateY(-1px);
}
@media (max-width: 600px) {
  .teacher-portal-button {
    width: 100%;
    margin-top: 12px;
  }
}
'''

if css_path.exists():
    old_css = css_path.read_text(encoding='utf-8')
    if '.teacher-portal-button' not in old_css:
        css_path.write_text(old_css.rstrip() + '\n\n' + css, encoding='utf-8')
else:
    css_path.write_text(css.lstrip(), encoding='utf-8')

print('Updated src/App.jsx and src/App.css. Student exam logic was not changed.')
print('Confirm src/TeacherDashboard.jsx exists and accepts onBackToExam.')
