const API_URL = "api.php";
const EXAM_ID = 1;
const REQUIRED_REMEMBERING = 12;
const REQUIRED_SYNTHESIZING = 18;
const TOTAL_REQUIRED_MC = REQUIRED_REMEMBERING + REQUIRED_SYNTHESIZING;
const QUESTION_TIME_SECONDS = 60;
const HYDRA_TIME_SECONDS = 30 * 60;

const SECTION_AVATARS = {
  A: "icons/avatar1.png",
  B: "icons/avatar2.png",
  C: "icons/avatar3.png",
  D: "icons/avatar4.png",
  E: "icons/avatar5.png"
};

const SECTION_THEMES = {
  A: { title: "Section A Assessment Page", badge: "Primary Theme: Purple", accent: "#9333EA" },
  B: { title: "Section B Assessment Page", badge: "Primary Theme: Pink", accent: "#EC4899" },
  C: { title: "Section C Assessment Page", badge: "Primary Theme: Green", accent: "#10B981" },
  D: { title: "Section D Assessment Page", badge: "Primary Theme: Blue / Orange", accent: "#3B82F6" },
  E: { title: "Section E Assessment Page", badge: "Primary Theme: Maroon", accent: "#991B1B" }
};

const BEGINNER_STARTER_CODE = `<?php
// Beginner Starter & Reference — adjustAC() (Same Logic & 30-Pt Rubric)
function adjustAC($rawTemp = null) {
    // 1. Read input from argument or $_POST['roomTemp'] with validation
    if ($rawTemp !== null && is_numeric($rawTemp)) {
        $input = $rawTemp;
    } elseif (isset($_POST['roomTemp']) && is_numeric($_POST['roomTemp'])) {
        $input = $_POST['roomTemp'];
    } else {
        $input = 24;
    }

    // 2. Convert to numeric value (float)
    $temp = (float)$input;

    // 3. Evaluate rules in order:
    //    - Below 20 (< 20) => "Heater On"
    //    - Between 20 and 26 inclusive (>= 20 && <= 26) => "Eco Standby"
    //    - Above 26 (> 26) => "Max Cooling"
    if ($temp < 20) {
        $modeText = "Heater On";
    } elseif ($temp >= 20 && $temp <= 26) {
        $modeText = "Eco Standby";
    } else {
        $modeText = "Max Cooling";
    }

    return $modeText;
}

$modeText = adjustAC();
?>
<p id="acMode"><?php echo htmlspecialchars($modeText); ?></p>`;

// User's questions (Items 1-30) + extra pool questions for per-login shuffling
const MC_BANK = [
  // ==================== REMEMBERING & UNDERSTANDING (Items 1-12 + Extra) ====================
  {
    id: "Q1",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "Which keyword declares a variable that can be reassigned(only)?",
    choices: ["const", "let", "keyword", "var"],
    answer: "let"
  },
  {
    id: "Q2",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "Which value is a Boolean?",
    choices: ["“true”", "“false”", "true", "1"],
    answer: "true"
  },
  {
    id: "Q3",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "Which value represents no assigned value yet?",
    choices: ["null", "undefined", "0", "false"],
    answer: "undefined"
  },
  {
    id: "Q4",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "Which selector targets an element with id=\"status\"?",
    choices: [".status", "status", "#status", "*status"],
    answer: "#status"
  },
  {
    id: "Q5",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "What does JS stand for?",
    choices: ["JavaSyntax", "JavaSource", "JavaScript", "JavalanguageS"],
    answer: "JavaScript"
  },
  {
    id: "Q6",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "What appears in the console?",
    code: 'console.log("Hello world");',
    choices: ["Hello world", "undefined", "\"Hello world\"", "Syntax error"],
    answer: "Hello world"
  },
  {
    id: "Q7",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "Which symbol prefixes a variable name in PHP?",
    choices: ["#", "$", "@", "&"],
    answer: "$"
  },
  {
    id: "Q8",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "Which SQL statement is used to retrieve data from a database table?",
    choices: ["FETCH", "GET", "SELECT", "PULL"],
    answer: "SELECT"
  },
  {
    id: "Q9",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "How do you start and end a standard PHP code block inside a file?",
    choices: ["<php> ... </php>", "<?php ... ?>", "<script type=\"php\"> ... </script>", "{{ ... }}"],
    answer: "<?php ... ?>"
  },
  {
    id: "Q10",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "Which SQL clause filters rows based on a specified condition?",
    choices: ["WHERE", "GROUP BY", "ORDER BY", "HAVING"],
    answer: "WHERE"
  },
  {
    id: "Q11",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "In PHP, which operator is used for string concatenation?",
    choices: ["+", ".", "&", "~"],
    answer: "."
  },
  {
    id: "Q12",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "Which SQL command adds a new row of data into a table?",
    choices: ["ADD ROW", "INSERT INTO", "UPDATE", "APPEND"],
    answer: "INSERT INTO"
  },
  // Extra Remembering items for per-login shuffling variety
  {
    id: "RE1",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "Which PHP superglobal array collects data submitted via an HTML form with method=\"POST\"?",
    choices: ["$_GET", "$_POST", "$_COOKIE", "$_FILES"],
    answer: "$_POST"
  },
  {
    id: "RE2",
    category: "remembering",
    label: "Remembering And Understanding",
    q: "Which PHP function escapes special characters to prevent XSS when outputting HTML?",
    choices: ["htmlspecialchars()", "json_decode()", "array_push()", "file_exists()"],
    answer: "htmlspecialchars()"
  },

  // ==================== SYNTHESIZING & EVALUATING (Items 13-30 + Extra) ====================
  {
    id: "Q13",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "Which practice best matches the type of information presented in a structured web document?",
    choices: [
      "dssad of the type of information presented",
      "Using semantic markup and structured data formats appropriate to the content",
      "Relying only on inline styles with no structural tags",
      "Duplicating unvalidated raw inputs across every file"
    ],
    answer: "Using semantic markup and structured data formats appropriate to the content"
  },
  {
    id: "Q14",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "A school wants its website to maintain the same visual design across several pages. Which solution best combines HTML and CSS for this requirement?",
    choices: [
      "Use semantic HTML for page structure and a shared external stylesheet for presentation",
      "Place complete style declarations directly inside every HTML element",
      "Duplicate the same CSS rules separately within each individual web page",
      "Use XML elements to define the appearance of every page"
    ],
    answer: "Use semantic HTML for page structure and a shared external stylesheet for presentation"
  },
  {
    id: "Q15",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "A library needs to represent book information that can be exchanged between different applications. The information includes title, author, ISBN, and publication year. Which approach is most appropriate?",
    choices: [
      "Create an XML structure with descriptive elements for each type of book information",
      "Create CSS rules for each book property and use them as the data structure",
      "Create HTML headings for each property without defining a consistent data structure",
      "Create separate web pages for each book property and combine them visually"
    ],
    answer: "Create an XML structure with descriptive elements for each type of book information"
  },
  {
    id: "Q16",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "A developer is designing a student profile page containing a heading, personal information, an image, and a list of enrolled subjects. Which combination provides the most appropriate structure?",
    choices: [
      "Use headings and paragraphs for information, an image element for the photo, and list elements for subjects",
      "Use image elements for all information and paragraphs only for the subject list",
      "Use CSS declarations as the primary structure for the student information",
      "Use XML elements directly as the visual structure of the web page"
    ],
    answer: "Use headings and paragraphs for information, an image element for the photo, and list elements for subjects"
  },
  {
    id: "Q17",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "A company wants product information to be stored in a structured format while allowing different web pages to display the same information in different designs. Which approach best satisfies both requirements?",
    choices: [
      "Store the data using XML and use HTML/CSS to present it according to each page's design",
      "Store the data entirely in CSS and modify the stylesheet whenever product information changes",
      "Store the data only in HTML and duplicate it for every page design",
      "Store the data using visual formatting rules and use CSS as the primary data repository"
    ],
    answer: "Store the data using XML and use HTML/CSS to present it according to each page's design"
  },
  {
    id: "Q18",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "A web developer needs a page containing a main heading, two sections of text, a navigation link, and a logo. Which design demonstrates an appropriate division of responsibilities?",
    choices: [
      "HTML defines the elements and their relationships, while CSS controls their appearance",
      "CSS defines the page elements, while HTML controls their visual formatting",
      "XML defines the page layout, while HTML is used only for visual styling",
      "HTTP defines the page structure, while CSS transfers the page resources"
    ],
    answer: "HTML defines the elements and their relationships, while CSS controls their appearance"
  },
  {
    id: "Q19",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "A school website contains ten pages that should use the same heading style, paragraph spacing, and overall typography. Which implementation would best support maintainability?",
    choices: [
      "Create shared CSS rules and apply them consistently across the pages",
      "Define the same style properties separately on every HTML element",
      "Create separate XML files containing visual formatting instructions for each page",
      "Place all formatting information inside each page's individual paragraph elements"
    ],
    answer: "Create shared CSS rules and apply them consistently across the pages"
  },
  {
    id: "Q20",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "A developer needs to create a webpage and also maintain a machine-readable version of the same information for another application. Which combination is most suitable?",
    choices: [
      "Use HTML for webpage structure and XML for structured data representation",
      "Use CSS for webpage structure and HTML for machine-readable data",
      "Use XML for visual presentation and CSS for data storage",
      "Use HTTP for webpage structure and HTML for data transmission"
    ],
    answer: "Use HTML for webpage structure and XML for structured data representation"
  },
  {
    id: "Q21",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "What does this PHP snippet output?",
    code: '$x = "5";\n$y = 3;\necho $x . $y;',
    choices: ["$x + $y", "8", "53", "Syntax error"],
    answer: "53"
  },
  {
    id: "Q22",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "What happens when this SQL query runs without a WHERE clause?",
    code: "UPDATE users SET status = 'inactive';",
    choices: [
      "It fails because WHERE is mandatory in UPDATE",
      "It updates status to 'inactive' for every row in users",
      "It updates only the first row in users",
      "It deletes all rows in users"
    ],
    answer: "It updates status to 'inactive' for every row in users"
  },
  {
    id: "Q23",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "Why might this PHP code produce a warning or unexpected result?",
    code: "$age = $_POST['age'];\necho $age + 1;",
    choices: [
      "The approach works, but a shared stylesheet would provide better consistency and maintainability",
      "The approach is required because CSS cannot be stored separately from HTML",
      "The approach is preferable because repeated styles improve long-term maintainability",
      "The approach prevents HTML elements from being interpreted by modern browsers"
    ],
    answer: "The approach works, but a shared stylesheet would provide better consistency and maintainability"
  },
  {
    id: "Q24",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "Which SQL query correctly finds users whose email ends with @example.com?",
    choices: [
      "SELECT * FROM users WHERE email = '%@example.com';",
      "SELECT * FROM users WHERE email LIKE '%@example.com';",
      "SELECT * FROM users WHERE email IN '@example.com';",
      "SELECT * FROM users WHERE email CONTAINS '@example.com';"
    ],
    answer: "SELECT * FROM users WHERE email LIKE '%@example.com';"
  },
  {
    id: "Q25",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "What will this PHP condition evaluate to?",
    code: "$score = 72;\n$passed = ($score >= 75) && ($score <= 100);\nvar_dump($passed);",
    choices: ["true", "false", "null", "0"],
    answer: "false"
  },
  {
    id: "Q26",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "Suppose an orders table has user_id and total. Which query calculates total spending per user for users who spent more than 100 overall?",
    choices: [
      "SELECT user_id, SUM(total) AS spent\nFROM orders\nWHERE SUM(total) > 100\nGROUP BY user_id;",
      "SELECT user_id, SUM(total) AS spent\nFROM orders\nGROUP BY user_id\nHAVING SUM(total) > 100;",
      "SELECT user_id, SUM(total) AS spent\nFROM orders\nORDER BY SUM(total) > 100;",
      "SELECT user_id, COUNT(total) AS spent\nFROM orders\nWHERE total > 100;"
    ],
    answer: "SELECT user_id, SUM(total) AS spent\nFROM orders\nGROUP BY user_id\nHAVING SUM(total) > 100;"
  },
  {
    id: "Q27",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "Suppose an orders table has user_id and total. Which query calculates total spending per user for users who spent more than 100 overall?",
    code: '$sql = "SELECT * FROM users WHERE id = " . $_GET[\'id\'];',
    choices: [
      "It slows down database indexing",
      "It exposes the code to SQL injection if $id contains malicious SQL",
      "PHP cannot pass strings to SQL databases",
      "SELECT queries cannot use variables"
    ],
    answer: "It exposes the code to SQL injection if $id contains malicious SQL"
  },
  {
    id: "Q28",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "What does this PHP function return when called as calcDiscount(100, 0.2)?",
    code: "function calcDiscount($price, $rate) {\n  $discount = $price * $rate;\n  return $price - $discount;\n}",
    choices: ["20", "80", "120", "null"],
    answer: "80"
  },
  {
    id: "Q29",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "A developer uses an ordered list for a set of navigation links where the sequence has no meaningful order. Which evaluation is most appropriate?",
    choices: [
      "An unordered list would better communicate that the items do not have a required sequence",
      "An ordered list is always required for navigation because links must have numerical positions",
      "A table would be more appropriate because navigation items are independent pieces of data",
      "XML elements should replace the list because HTML lists are intended only for numerical data"
    ],
    answer: "An unordered list would better communicate that the items do not have a required sequence"
  },
  {
    id: "Q30",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "What will this PHP loop output?",
    code: '$nums = [1, 2, 3];\nforeach ($nums as $n) {\n  echo ($n * 2) . " ";\n}',
    choices: ["0 1 2", "1 2 3", "2 4 6", "2 4 6 8"],
    answer: "2 4 6"
  },
  // Extra Synthesizing items for per-login shuffling variety
  {
    id: "SE1",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "When evaluating roomTemp = 23 using ($temp >= 20 && $temp <= 26), which AC mode applies?",
    choices: ["Heater On", "Eco Standby", "Max Cooling", "Off Mode"],
    answer: "Eco Standby"
  },
  {
    id: "SE2",
    category: "synthesizing",
    label: "Synthesizing And Evaluating",
    q: "When evaluating roomTemp = 18 using ($temp < 20), which AC mode applies?",
    choices: ["Heater On", "Eco Standby", "Max Cooling", "Defrost Only"],
    answer: "Heater On"
  }
];

let state = {
  student: null,
  sectionKey: "A",
  questions: [],
  answers: {},
  activeQuestionId: null,
  questionTimerId: null,
  questionTimeLeft: QUESTION_TIME_SECONDS,
  hydraTimerId: null,
  hydraTimeLeft: HYDRA_TIME_SECONDS,
  violationCount: 0,
  examLocked: false,
  examSubmitted: false,
  resultSummary: null
};

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildLoginShuffledQuestions() {
  const remPool = shuffleArray(MC_BANK.filter((q) => q.category === "remembering")).slice(0, REQUIRED_REMEMBERING);
  const synPool = shuffleArray(MC_BANK.filter((q) => q.category === "synthesizing")).slice(0, REQUIRED_SYNTHESIZING);
  return shuffleArray([...remPool, ...synPool]).map((q, index) => ({
    ...q,
    displayOrder: index + 1,
    choices: shuffleArray(q.choices)
  }));
}

function resolveSectionKey(rawSection = "") {
  const upper = String(rawSection || "").trim().toUpperCase();
  if (upper === "D-ORANGE") return "D";
  if (SECTION_AVATARS[upper]) return upper;
  const match = upper.match(/(?:^|[\s-])([A-E])$/);
  if (match && SECTION_AVATARS[match[1]]) return match[1];
  return "A";
}

function getSectionAvatarSrc(sectionValue) {
  const key = resolveSectionKey(sectionValue);
  return SECTION_AVATARS[key] || "icons/avatar1.png";
}

function applySectionAppearance(sectionValue) {
  const key = resolveSectionKey(sectionValue);
  const avatarSrc = getSectionAvatarSrc(key);
  const theme = SECTION_THEMES[key] || SECTION_THEMES.A;

  state.sectionKey = key;
  document.body.setAttribute("data-section", key);
  if (window.location.hash !== `#section-${key}`) {
    history.replaceState(null, "", `#section-${key}`);
  }

  const avatarIds = [
    "headerSectionAvatar",
    "hudSectionAvatar",
    "bannerSectionAvatar",
    "hydraSectionAvatar",
    "resultSectionAvatar",
    "modalSectionAvatar"
  ];
  avatarIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.alt = `Section ${key} Avatar`;
      el.onerror = () => {
        el.onerror = null;
        el.src = "icons/avatar1.png";
      };
      el.src = avatarSrc;
    }
  });

  const tag = document.getElementById("headerSectionTag");
  if (tag) {
    tag.textContent = `Section ${key}`;
    tag.classList.remove("hidden");
  }

  const bannerTitle = document.getElementById("bannerSectionTitle");
  const bannerBadge = document.getElementById("bannerColorBadge");
  if (bannerTitle) bannerTitle.textContent = theme.title;
  if (bannerBadge) bannerBadge.textContent = theme.badge;
}

function showProctorToast(message) {
  const toast = document.getElementById("proctorToast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(showProctorToast._timer);
  showProctorToast._timer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 4200);
}

async function logViolation(violationType, details) {
  if (!state.examLocked || state.examSubmitted || !state.student) return;
  state.violationCount += 1;
  showProctorToast(`Proctor Notice (#${state.violationCount}): ${details}`);

  try {
    await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "log_violation",
        exam_id: EXAM_ID,
        student_db_id: state.student.db_id,
        summary_id: state.student.summary_id,
        violation_type: violationType,
        violation_details: details,
        strike_number: state.violationCount
      })
    });
  } catch (_) {
    // Keep local strike count even if transient network issue occurs
  }
}

async function enterFullscreenSafe() {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
  } catch (_) {
    // Browser may block fullscreen if not triggered by direct gesture
  }
}

async function exitFullscreenSafe() {
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch (_) {
    // Ignore if already exited
  }
}

function attachLockdownListeners() {
  document.addEventListener("visibilitychange", () => {
    if (state.examLocked && !state.examSubmitted && document.hidden) {
      logViolation("changing_tabs", "Tab switch or window hidden detected during exam.");
    }
  });

  window.addEventListener("blur", () => {
    if (state.examLocked && !state.examSubmitted) {
      logViolation("window_blur", "Exam window lost focus.");
    }
  });

  document.addEventListener("contextmenu", (e) => {
    if (state.examLocked && !state.examSubmitted) {
      e.preventDefault();
      logViolation("right_click", "Right-click context menu blocked during exam.");
    }
  });

  ["copy", "cut", "paste"].forEach((evtName) => {
    document.addEventListener(evtName, (e) => {
      if (state.examLocked && !state.examSubmitted) {
        const targetId = e.target && e.target.id;
        if (targetId !== "hydraCodeInput") {
          e.preventDefault();
          logViolation("copy_paste", `${evtName.toUpperCase()} blocked during exam.`);
        }
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if (!state.examLocked || state.examSubmitted) return;
    if (e.key === "F12" || (e.ctrlKey && e.shiftKey && ["I", "J", "C"].includes(e.key.toUpperCase()))) {
      e.preventDefault();
      logViolation("other", "Developer tools shortcut blocked during exam.");
    }
  });

  document.addEventListener("fullscreenchange", () => {
    if (state.examLocked && !state.examSubmitted && !document.fullscreenElement) {
      logViolation("other", "Exited fullscreen mode while exam is active.");
      enterFullscreenSafe();
    }
  });
}

function renderCategoryOverview() {
  const grid = document.getElementById("categoryPickerGrid");
  if (!grid) return;
  const totalRemPool = MC_BANK.filter((q) => q.category === "remembering").length;
  const totalSynPool = MC_BANK.filter((q) => q.category === "synthesizing").length;

  grid.innerHTML = `
    <div class="cat-card-btn selected">
      <strong>Remembering And Understanding</strong>
      <span class="cat-card-desc">Required: 12 items (drawn from ${totalRemPool} pool items, shuffled each login)</span>
    </div>
    <div class="cat-card-btn selected">
      <strong>Synthesizing And Evaluating</strong>
      <span class="cat-card-desc">Required: 18 items (drawn from ${totalSynPool} pool items, shuffled each login)</span>
    </div>
  `;
}

function getAnsweredCountByCategory(category) {
  return Object.values(state.answers).filter((a) => a.category === category).length;
}

function getTotalAnsweredCount() {
  return Object.keys(state.answers).length;
}

function updateHudAndBoard() {
  const totalAnswered = getTotalAnsweredCount();
  const remaining = Math.max(0, TOTAL_REQUIRED_MC - totalAnswered);

  const hudProgress = document.getElementById("hudProgress");
  if (hudProgress) hudProgress.textContent = `${totalAnswered} / ${TOTAL_REQUIRED_MC}`;

  const remVal = document.getElementById("remainingCount");
  if (remVal) remVal.textContent = `${remaining} ${remaining === 1 ? "Item" : "Items"}`;

  const modalCounter = document.getElementById("modalItemCounter");
  const modalTotal = document.getElementById("modalItemTotal");
  if (modalCounter) modalCounter.textContent = String(totalAnswered);
  if (modalTotal) modalTotal.textContent = String(TOTAL_REQUIRED_MC);

  const boardGrid = document.getElementById("categoriesBoardGrid");
  if (!boardGrid) return;

  const remAnswered = getAnsweredCountByCategory("remembering");
  const synAnswered = getAnsweredCountByCategory("synthesizing");
  const remDone = remAnswered >= REQUIRED_REMEMBERING;
  const synDone = synAnswered >= REQUIRED_SYNTHESIZING;

  const renderCategorySection = (catKey, title, icon, answeredCount, requiredCount, isCategoryComplete) => {
    const items = state.questions.filter((q) => q.category === catKey);
    const buttonsHtml = items.map((q, idx) => {
      const isAnswered = Boolean(state.answers[q.id]);
      const isDisabled = isAnswered || isCategoryComplete;
      const statusLabel = isAnswered ? "Answered" : isCategoryComplete ? "Quota Met" : "Select";
      return `
        <button type="button"
          class="tile-btn tile-purple ${isAnswered ? "answered" : ""}"
          ${isDisabled ? "disabled" : ""}
          onclick="openQuestionModal('${q.id}')">
          <span class="tile-left">
            <span class="tile-num">#${idx + 1}</span>
            <span class="tile-label">Item ${idx + 1}</span>
          </span>
          <span class="tile-status">${statusLabel}</span>
        </button>
      `;
    }).join("");

    return `
      <div class="cat-column">
        <div class="col-header">
          <div class="col-header-top">
            <span class="col-icon">${icon}</span>
            <span class="diff-badge badge-purple">${answeredCount} / ${requiredCount} Required</span>
          </div>
          <h3 class="col-title">${title}</h3>
          <p class="col-desc">Select an item number to answer. Answered items become disabled automatically.</p>
        </div>
        <div class="tiles-stack">${buttonsHtml}</div>
      </div>
    `;
  };

  const allMcDone = remDone && synDone;
  boardGrid.innerHTML = `
    ${renderCategorySection("remembering", "Remembering And Understanding", "📘", remAnswered, REQUIRED_REMEMBERING, remDone)}
    ${renderCategorySection("synthesizing", "Synthesizing And Evaluating", "🧠", synAnswered, REQUIRED_SYNTHESIZING, synDone)}
    <div class="cat-column" style="grid-column: 1 / -1;">
      <div class="col-header">
        <div class="col-header-top">
          <span class="col-icon">❄️</span>
          <span class="diff-badge badge-pink">${allMcDone ? "Unlocked" : "Complete 30 MC First"}</span>
        </div>
        <h3 class="col-title">Stage 2: Applying and Analyzing &mdash; Implement adjustAC() (30 Points)</h3>
        <p class="col-desc">
          ${allMcDone
            ? "All 30 multiple-choice items are complete. Proceed to the adjustAC() PHP coding challenge."
            : `Complete ${REQUIRED_REMEMBERING} Remembering (${remAnswered}/${REQUIRED_REMEMBERING}) and ${REQUIRED_SYNTHESIZING} Synthesizing (${synAnswered}/${REQUIRED_SYNTHESIZING}) items to unlock Stage 2.`}
        </p>
      </div>
      <button type="button" class="primary-btn" ${allMcDone ? "" : "disabled"} onclick="startHydraStage()">
        Proceed to Code Challenge (Stage 2) &rarr;
      </button>
    </div>
  `;
}

function openQuestionModal(questionId) {
  if (state.answers[questionId]) return;
  if (state.activeQuestionId && state.activeQuestionId !== questionId) return;

  const q = state.questions.find((item) => item.id === questionId);
  if (!q) return;

  state.activeQuestionId = q.id;
  state.questionTimeLeft = QUESTION_TIME_SECONDS;

  document.getElementById("modalCatName").textContent = q.label;
  document.getElementById("modalTaskNum").textContent = `Item #${q.displayOrder}`;
  document.getElementById("modalQuestionText").textContent = q.q;
  document.getElementById("modalTimerText").textContent = `${state.questionTimeLeft}s`;

  const codeWrapper = document.getElementById("modalCodeWrapper");
  const codeBlock = document.getElementById("modalCodeBlock");
  if (q.code) {
    codeBlock.textContent = q.code;
    codeWrapper.classList.remove("hidden");
  } else {
    codeBlock.textContent = "";
    codeWrapper.classList.add("hidden");
  }

  // Render choice text via textContent so special characters (<, >, &, quotes) display reliably
  const choicesGrid = document.getElementById("modalChoicesGrid");
  choicesGrid.innerHTML = "";
  const letters = ["A", "B", "C", "D"];

  q.choices.forEach((choiceText, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-btn";

    const letterSpan = document.createElement("span");
    letterSpan.className = "choice-letter";
    letterSpan.textContent = letters[index] || String(index + 1);

    const textSpan = document.createElement("span");
    textSpan.textContent = choiceText;

    btn.appendChild(letterSpan);
    btn.appendChild(textSpan);
    btn.addEventListener("click", () => recordMcAnswer(q, choiceText));
    choicesGrid.appendChild(btn);
  });

  document.getElementById("questionModal").classList.remove("hidden");
  startQuestionCountdown(q);
}

function startQuestionCountdown(q) {
  clearInterval(state.questionTimerId);
  state.questionTimerId = setInterval(() => {
    state.questionTimeLeft -= 1;
    const timerEl = document.getElementById("modalTimerText");
    if (timerEl) timerEl.textContent = `${Math.max(0, state.questionTimeLeft)}s`;

    if (state.questionTimeLeft <= 0) {
      clearInterval(state.questionTimerId);
      recordMcAnswer(q, "__TIME_EXPIRED__");
    }
  }, 1000);
}

function recordMcAnswer(q, selectedChoice) {
  clearInterval(state.questionTimerId);
  const isCorrect = selectedChoice === q.answer;
  state.answers[q.id] = {
    questionId: q.id,
    questionText: q.q,
    category: q.category,
    selected: selectedChoice === "__TIME_EXPIRED__" ? "No Answer (Time Expired)" : selectedChoice,
    correct: q.answer,
    isCorrect
  };

  state.activeQuestionId = null;
  document.getElementById("questionModal").classList.add("hidden");
  updateHudAndBoard();
}

function startHydraStage() {
  if (getTotalAnsweredCount() < TOTAL_REQUIRED_MC) return;

  document.getElementById("boardScreen").classList.add("hidden");
  document.getElementById("hydraScreen").classList.remove("hidden");

  const editor = document.getElementById("hydraCodeInput");
  if (editor && !editor.value.trim()) {
    editor.value = BEGINNER_STARTER_CODE;
  }

  clearInterval(state.hydraTimerId);
  state.hydraTimeLeft = HYDRA_TIME_SECONDS;
  updateHydraTimerDisplay();
  state.hydraTimerId = setInterval(() => {
    state.hydraTimeLeft -= 1;
    updateHydraTimerDisplay();
    if (state.hydraTimeLeft <= 0) {
      clearInterval(state.hydraTimerId);
      submitCodeHydra(true);
    }
  }, 1000);
}

function updateHydraTimerDisplay() {
  const safeSec = Math.max(0, state.hydraTimeLeft);
  const mins = String(Math.floor(safeSec / 60)).padStart(2, "0");
  const secs = String(safeSec % 60).padStart(2, "0");
  const el = document.getElementById("hydraTimerText");
  if (el) el.textContent = `${mins}:${secs}`;
}

// 6 rubric criteria * 5 points each = 30 points total for adjustAC()
function evaluateHydraCodeRubric(code) {
  const normalized = code.replace(/\s+/g, " ");
  const checks = [];

  // 1. PHP Function Definition (5 pts)
  const hasFn = /function\s+adjustAC\s*\(/i.test(code);
  const fnPts = hasFn ? 5 : (/function\s+/i.test(code) ? 2 : 0);
  checks.push({ label: "PHP Function Definition (adjustAC)", earned: fnPts, max: 5 });

  // 2. Input Retrieval & Type Conversion (5 pts)
  const hasRoomTempInput = /roomTemp/i.test(code) && (/\$_POST/i.test(code) || /\$rawTemp|\$\w+Temp/i.test(code));
  const hasCast = /\(\s*(float|int|double|number)\s*\)/i.test(code);
  const inputPts = (hasRoomTempInput ? 3 : 0) + (hasCast ? 2 : 0);
  checks.push({ label: "Input Retrieval & Type Conversion", earned: inputPts, max: 5 });

  // 3. Lower & Upper Bound Logic (5 pts)
  const hasLower = /<\s*20/.test(normalized);
  const hasUpper = />\s*26/.test(normalized);
  const hasElseIf = /elseif|else\s+if/i.test(normalized);
  const boundPts = (hasLower ? 2 : 0) + (hasUpper ? 2 : 0) + (hasElseIf ? 1 : 0);
  checks.push({ label: "Lower & Upper Bound Logic (<20 & >26)", earned: boundPts, max: 5 });

  // 4. Inclusive Range & Logical && (5 pts)
  const hasAnd = /&&/.test(normalized);
  const has20Bound = />=\s*20/.test(normalized);
  const has26Bound = /<=\s*26/.test(normalized);
  const hasEcoMode = /Eco Standby/i.test(code);
  const rangePts = (hasAnd ? 2 : 0) + (has20Bound ? 1 : 0) + (has26Bound ? 1 : 0) + (hasEcoMode ? 1 : 0);
  checks.push({ label: "Inclusive Range (20..26) & Logical &&", earned: rangePts, max: 5 });

  // 5. HTML Output & Escaping (5 pts)
  const hasAcModeId = /acMode/.test(code);
  const hasHeaterMode = /Heater On/i.test(code);
  const hasCoolingMode = /Max Cooling/i.test(code);
  const hasEscape = /htmlspecialchars/i.test(code);
  const outPts = (hasAcModeId ? 2 : 0) + (hasEscape ? 1 : 0) + ((hasHeaterMode && hasCoolingMode) ? 2 : ((hasHeaterMode || hasCoolingMode) ? 1 : 0));
  checks.push({ label: "HTML Output (<p id=\"acMode\">) & Escaping", earned: outPts, max: 5 });

  // 6. Validation & Code Cleanliness (5 pts)
  const hasValidation = /isset\s*\(|is_numeric\s*\(|empty\s*\(/i.test(code);
  const isClean = code.trim().length >= 60;
  const valPts = (hasValidation ? 3 : 0) + (isClean ? 2 : 0);
  checks.push({ label: "Validation & Code Cleanliness", earned: valPts, max: 5 });

  const score = checks.reduce((sum, item) => sum + item.earned, 0);
  return { score, maxScore: 30, checks };
}

async function submitCodeHydra(autoSubmitted = false) {
  if (state.examSubmitted) return;
  const editor = document.getElementById("hydraCodeInput");
  const errEl = document.getElementById("hydraErrorMsg");
  const code = editor ? editor.value.trim() : "";

  if (!code && !autoSubmitted) {
    if (errEl) errEl.classList.remove("hidden");
    return;
  }
  if (errEl) errEl.classList.add("hidden");

  clearInterval(state.hydraTimerId);
  clearInterval(state.questionTimerId);

  const mcScore = Object.values(state.answers).filter((a) => a.isCorrect).length;
  const hydraEval = evaluateHydraCodeRubric(code);
  const totalScore = mcScore + hydraEval.score;
  const submittedAt = new Date().toLocaleString();

  state.examSubmitted = true;
  state.examLocked = false;

  try {
    await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit_exam",
        exam_id: EXAM_ID,
        student_db_id: state.student.db_id,
        mc_score: mcScore,
        code_score: hydraEval.score,
        violation_count: state.violationCount
      })
    });
  } catch (_) {
    // Result screen still displays calculated exam summary
  }

  await exitFullscreenSafe();
  renderResultScreen(mcScore, hydraEval, totalScore, submittedAt);
}

function renderResultScreen(mcScore, hydraEval, totalScore, submittedAt) {
  document.getElementById("startScreen").classList.add("hidden");
  document.getElementById("boardScreen").classList.add("hidden");
  document.getElementById("hydraScreen").classList.add("hidden");
  document.getElementById("questionModal").classList.add("hidden");
  document.getElementById("logoutBtn").classList.add("hidden");
  document.getElementById("resultScreen").classList.remove("hidden");

  document.getElementById("resFullName").textContent = state.student.fullname;
  document.getElementById("resStudentId").textContent = state.student.student_id;
  document.getElementById("resYearSection").textContent = state.student.yearandsection;
  document.getElementById("resSubmittedAt").textContent = submittedAt;

  document.getElementById("resMcScore").textContent = `${mcScore}/${TOTAL_REQUIRED_MC}`;
  document.getElementById("resHydraScore").textContent = `${hydraEval.score}/30`;
  document.getElementById("resTotalScore").textContent = `${totalScore}/60`;

  state.resultSummary = {
    fullname: state.student.fullname,
    studentId: state.student.student_id,
    section: state.student.yearandsection,
    submittedAt,
    mcScore,
    hydraScore: hydraEval.score,
    totalScore,
    violations: state.violationCount
  };

  const hydraBreakdown = document.getElementById("resHydraBreakdown");
  if (hydraBreakdown) {
    hydraBreakdown.innerHTML = `
      <h3 class="section-heading text-pink">PHP Code Challenge (adjustAC) &mdash; Rubric Breakdown (${hydraEval.score}/30 Pts)</h3>
      <ul class="rules-list">
        ${hydraEval.checks.map((c) => `<li><strong>${c.label}:</strong> ${c.earned}/${c.max} pts</li>`).join("")}
      </ul>
    `;
  }

  const mcBreakdown = document.getElementById("resMcBreakdown");
  if (mcBreakdown) {
    mcBreakdown.innerHTML = `<h3 class="section-heading text-indigo" style="margin-top:20px;">Multiple Choice Answers Review (${mcScore}/${TOTAL_REQUIRED_MC})</h3>`;
    Object.values(state.answers).forEach((ans, i) => {
      const card = document.createElement("div");
      card.className = `review-card ${ans.isCorrect ? "correct" : "incorrect"}`;

      const top = document.createElement("div");
      top.className = "review-top";

      const qTitle = document.createElement("strong");
      qTitle.textContent = `#${i + 1}: ${ans.questionText}`;

      const badge = document.createElement("span");
      badge.className = `status-pill ${ans.isCorrect ? "pass" : "fail"}`;
      badge.textContent = ans.isCorrect ? "Correct" : "Incorrect";

      top.appendChild(qTitle);
      top.appendChild(badge);

      const grid = document.createElement("div");
      grid.className = "review-answers-grid";

      const yourBox = document.createElement("div");
      yourBox.className = "ans-box";
      yourBox.innerHTML = `<span class="ans-box-label">Your Answer</span>`;
      const yourVal = document.createElement("span");
      yourVal.textContent = ans.selected;
      yourBox.appendChild(yourVal);

      const corrBox = document.createElement("div");
      corrBox.className = "ans-box";
      corrBox.innerHTML = `<span class="ans-box-label">Correct Answer</span>`;
      const corrVal = document.createElement("span");
      corrVal.textContent = ans.correct;
      corrBox.appendChild(corrVal);

      grid.appendChild(yourBox);
      grid.appendChild(corrBox);
      card.appendChild(top);
      card.appendChild(grid);
      mcBreakdown.appendChild(card);
    });
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function triggerCanvasDownload(canvas, filename) {
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function downloadScoreCardImage() {
  if (!state.resultSummary) return;
  const r = state.resultSummary;
  const theme = SECTION_THEMES[state.sectionKey] || SECTION_THEMES.A;
  const accent = theme.accent || "#9333EA";

  const canvas = document.createElement("canvas");
  canvas.width = 760;
  canvas.height = 540;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawRoundedRect(ctx, 32, 28, 696, 484, 24);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();

  drawRoundedRect(ctx, 32, 28, 696, 84, 24);
  ctx.fillStyle = accent;
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText("EXAMINATION SCORECARD", 60, 66);
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.fillText("Web Systems and Technology - Final Examination", 60, 90);

  const avatarImg = document.getElementById("resultSectionAvatar");
  if (avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(650, 168, 38, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatarImg, 612, 130, 76, 76);
    ctx.restore();
  }

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText(r.fullname, 60, 156);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 14px system-ui, sans-serif";
  ctx.fillText(`Student ID: ${r.studentId}   |   Section: ${r.section}`, 60, 184);
  ctx.fillText(`Submitted: ${r.submittedAt}`, 60, 208);

  const boxes = [
    { label: "MULTIPLE CHOICE", val: `${r.mcScore}/${TOTAL_REQUIRED_MC}`, x: 60, color: "#a5b4fc" },
    { label: "CODE CHALLENGE", val: `${r.hydraScore}/30`, x: 282, color: "#f472b6" },
    { label: "OVERALL SCORE", val: `${r.totalScore}/60`, x: 504, color: r.totalScore >= 30 ? "#34d399" : "#fb7185" }
  ];

  boxes.forEach((b) => {
    drawRoundedRect(ctx, b.x, 244, 196, 118, 16);
    ctx.fillStyle = "#020617";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#334155";
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText(b.label, b.x + 18, 274);

    ctx.fillStyle = b.color;
    ctx.font = "bold 30px system-ui, sans-serif";
    ctx.fillText(b.val, b.x + 18, 324);
  });

  const remark = r.totalScore >= 30 && r.totalScore <= 60 ? "PASSED" : "NEEDS REVIEW / FAILED";
  drawRoundedRect(ctx, 60, 392, 640, 88, 16);
  ctx.fillStyle = "#020617";
  ctx.fill();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(`Status: ${remark}   •   Logged Violations: ${r.violations}`, 82, 428);

  ctx.fillStyle = "#64748b";
  ctx.font = "500 12px system-ui, sans-serif";
  ctx.fillText("Official ScoreCard generated by Web Systems and Technology Examination Portal", 82, 456);

  triggerCanvasDownload(canvas, `ScoreCard_${r.studentId}.png`);
}

function downloadResultReport() {
  if (!state.resultSummary) return;
  const r = state.resultSummary;
  const content = [
    "WEB SYSTEMS AND TECHNOLOGY - FINAL EXAMINATION RESULT",
    "===================================================",
    `Full Name:          ${r.fullname}`,
    `Student ID:         ${r.studentId}`,
    `Year & Section:     ${r.section}`,
    `Submitted Date/Time:${r.submittedAt}`,
    `Multiple Choice:    ${r.mcScore} / ${TOTAL_REQUIRED_MC}`,
    `Code Challenge:     ${r.hydraScore} / 30`,
    `Overall Result:     ${r.totalScore} / 60`,
    `Proctor Violations: ${r.violations}`
  ].join("\n");

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Exam_Result_${r.studentId}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function logoutStudent() {
  clearInterval(state.questionTimerId);
  clearInterval(state.hydraTimerId);
  state.examLocked = false;
  state.activeQuestionId = null;
  state.student = null;
  state.answers = {};
  state.questions = [];
  state.violationCount = 0;

  exitFullscreenSafe();
  document.getElementById("hudContainer").classList.add("hidden");
  document.getElementById("logoutBtn").classList.add("hidden");
  document.getElementById("boardScreen").classList.add("hidden");
  document.getElementById("hydraScreen").classList.add("hidden");
  document.getElementById("resultScreen").classList.add("hidden");
  document.getElementById("questionModal").classList.add("hidden");
  document.getElementById("startScreen").classList.remove("hidden");
}

async function handleStartSubmit(event) {
  event.preventDefault();

  const studentIdInput = document.getElementById("inputStudentId").value.trim();
  const sectionInput = document.getElementById("inputSection").value.trim();
  const fullnameInput = document.getElementById("inputFullName").value.trim();
  const errEl = document.getElementById("verifyErrorMsg");
  const submitBtn = document.getElementById("verifySubmitBtn");

  if (!studentIdInput || !sectionInput || !fullnameInput) {
    errEl.textContent = "Please complete your Student ID, Section, and Full Name.";
    errEl.classList.remove("hidden");
    return;
  }

  errEl.classList.add("hidden");
  submitBtn.disabled = true;
  submitBtn.textContent = "Verifying Record...";

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "verify_student",
        exam_id: EXAM_ID,
        student_id: studentIdInput,
        section: sectionInput,
        fullname: fullnameInput
      })
    });

    const data = await res.json();
    if (!data.ok) {
      errEl.textContent = data.message || "Student verification failed.";
      errEl.classList.remove("hidden");
      return;
    }

    state.student = data.student;
    state.answers = {};
    state.activeQuestionId = null;
    state.violationCount = 0;
    state.examSubmitted = false;
    state.examLocked = true;
    state.questions = buildLoginShuffledQuestions();

    applySectionAppearance(data.student.yearandsection || sectionInput);

    document.getElementById("hudName").textContent = data.student.fullname;
    document.getElementById("hudSection").textContent = `${data.student.student_id} • ${data.student.yearandsection}`;
    document.getElementById("bannerStudentId").textContent = data.student.student_id;
    document.getElementById("bannerStudentName").textContent = data.student.fullname;

    document.getElementById("startScreen").classList.add("hidden");
    document.getElementById("boardScreen").classList.remove("hidden");
    document.getElementById("hudContainer").classList.remove("hidden");
    document.getElementById("logoutBtn").classList.remove("hidden");

    updateHudAndBoard();
    await enterFullscreenSafe();
  } catch (_) {
    errEl.textContent = "Server connection failed. Verify api.php is running.";
    errEl.classList.remove("hidden");
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = "Verify &amp; Start Examination &rarr;";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const sectionSelect = document.getElementById("inputSection");
  if (sectionSelect) {
    sectionSelect.addEventListener("change", (e) => {
      applySectionAppearance(e.target.value || "A");
    });
  }

  const startForm = document.getElementById("startForm");
  if (startForm) {
    startForm.addEventListener("submit", handleStartSubmit);
  }

  renderCategoryOverview();
  attachLockdownListeners();
});