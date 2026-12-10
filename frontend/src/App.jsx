
import './App.css';

function App() {
  return (
    <main className="app-container">
      <header className="app-header">
        <h1>WST Final Examination</h1>
        <p>Web Systems and Technology</p>
      </header>

      <section className="welcome-card">
        <h2>Welcome to the Examination</h2>
        <p>
          Please verify your student information
          before starting the examination.
        </p>

        <button type="button">
          Begin Verification
        </button>
      </section>
    </main>
  );
}

export default App;
