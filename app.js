// --- Quiz Questions Data ---
const QUESTIONS = [
  {
    id: 1,
    question: "What is the smallest unit of an element?",
    options: ["Molecule", "Atom", "Cell", "Compound"],
    correct: 1 // Atom (B)
  },
  {
    id: 2,
    question: "Where are electrons found?",
    options: ["Nucleus", "Electron shells", "Protons", "Center only"],
    correct: 1 // Electron shells (B)
  },
  {
    id: 3,
    question: "What particle has a positive charge?",
    options: ["Electron", "Neutron", "Proton", "Photon"],
    correct: 2 // Proton (C)
  },
  {
    id: 4,
    question: "What particle has no charge?",
    options: ["Proton", "Electron", "Neutron", "Ion"],
    correct: 2 // Neutron (C)
  },
  {
    id: 5,
    question: "What determines the element of an atom?",
    options: ["Electrons", "Neutrons", "Protons", "Mass number"],
    correct: 2 // Protons (C)
  },
  {
    id: 6,
    question: "What is a neutral atom?",
    options: [
      "More protons than electrons",
      "More electrons than protons",
      "Equal protons and electrons",
      "No nucleus"
    ],
    correct: 2 // Equal protons and electrons (C)
  },
  {
    id: 7,
    question: "If an atom gains an electron, it becomes:",
    options: ["Positive ion", "Negative ion", "Neutral atom", "Neutron"],
    correct: 1 // Negative ion (B)
  },
  {
    id: 8,
    question: "What is the center of an atom called?",
    options: ["Shell", "Orbit", "Nucleus", "Layer"],
    correct: 2 // Nucleus (C)
  },
  {
    id: 9,
    question: "Which particles are found in the nucleus?",
    options: [
      "Electrons only",
      "Protons and neutrons",
      "Electrons and protons",
      "Electrons and neutrons"
    ],
    correct: 1 // Protons and neutrons (B)
  },
  {
    id: 10,
    question: "Which part of an atom contains most of its mass?",
    options: ["Electron shells", "Electrons", "Nucleus", "Outer orbit"],
    correct: 2 // Nucleus (C)
  }
];

// --- Application State ---
let state = {
  currentScreen: 'landing', // landing, quiz, results, certificate
  currentIndex: 0,
  userAnswers: Array(QUESTIONS.length).fill(null),
  timerInterval: null,
  timeElapsed: 0, // in seconds
  score: 0,
  userName: ''
};

// --- DOM References ---
const screens = {
  landing: document.getElementById('screen-landing'),
  quiz: document.getElementById('screen-quiz'),
  results: document.getElementById('screen-results'),
  certificate: document.getElementById('screen-certificate')
};

const btnStart = document.getElementById('btn-start');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnRestart = document.getElementById('btn-restart');
const btnGetCertificate = document.getElementById('btn-get-certificate');
const btnPrintCert = document.getElementById('btn-print-cert');
const btnShareCert = document.getElementById('btn-share-cert');
const btnBackToResults = document.getElementById('btn-back-to-results');

const progressBar = document.getElementById('quiz-progress');
const questionIndexLabel = document.getElementById('question-index-label');
const progressPercentage = document.getElementById('progress-percentage');
const timerVal = document.getElementById('timer-val');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');

const scoreVal = document.getElementById('score-val');
const scoreRing = document.getElementById('score-ring');
const feedbackHeadline = document.getElementById('feedback-headline');
const feedbackDesc = document.getElementById('feedback-desc');
const userNameInput = document.getElementById('user-name-input');
const nameErrorMsg = document.getElementById('name-error-msg');

const certName = document.getElementById('cert-name');
const certDate = document.getElementById('cert-date');
const certScore = document.getElementById('cert-score');
const certId = document.getElementById('cert-id');

const toast = document.getElementById('toast');
const toastText = document.getElementById('toast-text');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  // Load saved state if any (excluding name to ensure certification details are verified fresh)
  loadStateFromStorage();
  
  // Event Listeners
  btnStart.addEventListener('click', startQuiz);
  btnPrev.addEventListener('click', prevQuestion);
  btnNext.addEventListener('click', handleNextButton);
  btnRestart.addEventListener('click', restartQuiz);
  btnGetCertificate.addEventListener('click', claimCertificate);
  btnPrintCert.addEventListener('click', () => window.print());
  btnShareCert.addEventListener('click', shareCertificate);
  btnBackToResults.addEventListener('click', () => switchScreen('results'));

  // Input listener to clear errors on typing
  userNameInput.addEventListener('input', () => {
    nameErrorMsg.style.display = 'none';
  });

  // Render correct initial screen
  switchScreen(state.currentScreen, false);
});

// --- Navigation & Screen Manager ---
function switchScreen(newScreen, animate = true) {
  state.currentScreen = newScreen;
  saveStateToStorage();

  // Hide all screens, show target screen
  Object.keys(screens).forEach(key => {
    if (key === newScreen) {
      screens[key].style.display = 'block';
      // Force repaint to allow transition
      screens[key].offsetHeight;
      
      if (animate) {
        screens[key].classList.add('active');
      } else {
        // Direct activation without animations
        screens[key].style.opacity = '1';
        screens[key].style.transform = 'translateY(0)';
        screens[key].classList.add('active');
      }
    } else {
      screens[key].classList.remove('active');
      screens[key].style.display = 'none';
    }
  });

  // Screen-specific triggers
  if (newScreen === 'quiz') {
    startTimer();
    renderQuestion();
  } else {
    stopTimer();
  }

  if (newScreen === 'results') {
    renderResults();
  }

  if (newScreen === 'certificate') {
    renderCertificate();
  }
}

// --- LocalStorage Helpers ---
function saveStateToStorage() {
  const localData = {
    currentScreen: state.currentScreen,
    currentIndex: state.currentIndex,
    userAnswers: state.userAnswers,
    timeElapsed: state.timeElapsed,
    score: state.score
  };
  localStorage.setItem('atomic_explorer_quiz_state', JSON.stringify(localData));
}

function loadStateFromStorage() {
  const saved = localStorage.getItem('atomic_explorer_quiz_state');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      // Validate schema
      if (parsed.currentScreen && Array.isArray(parsed.userAnswers)) {
        state.currentScreen = parsed.currentScreen;
        state.currentIndex = parsed.currentIndex;
        state.userAnswers = parsed.userAnswers;
        state.timeElapsed = parsed.timeElapsed || 0;
        state.score = parsed.score || 0;
      }
    } catch (e) {
      console.error("Error loading cached state", e);
    }
  }
}

// --- Timer Management ---
function startTimer() {
  if (state.timerInterval) clearInterval(state.timerInterval);
  
  updateTimerDisplay();
  state.timerInterval = setInterval(() => {
    state.timeElapsed++;
    updateTimerDisplay();
    // Save timer periodically
    if (state.timeElapsed % 5 === 0) saveStateToStorage();
  }, 1000);
}

function stopTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
}

function updateTimerDisplay() {
  const minutes = Math.floor(state.timeElapsed / 60);
  const seconds = state.timeElapsed % 60;
  
  const minStr = minutes.toString().padStart(2, '0');
  const secStr = seconds.toString().padStart(2, '0');
  
  timerVal.textContent = `${minStr}:${secStr}`;
}

// --- Quiz Actions ---
function startQuiz() {
  state.currentIndex = 0;
  state.userAnswers = Array(QUESTIONS.length).fill(null);
  state.timeElapsed = 0;
  state.score = 0;
  userNameInput.value = '';
  switchScreen('quiz');
}

function renderQuestion() {
  const q = QUESTIONS[state.currentIndex];
  
  // Set question text
  questionText.textContent = q.question;
  
  // Clear & render options
  optionsContainer.innerHTML = '';
  
  q.options.forEach((opt, idx) => {
    const letter = String.fromCharCode(65 + idx); // A, B, C, D
    const button = document.createElement('button');
    button.className = 'option-btn';
    button.id = `opt-${letter}`;
    
    // Check if option was previously selected
    if (state.userAnswers[state.currentIndex] === idx) {
      button.classList.add('selected');
    }
    
    button.innerHTML = `
      <span class="option-letter">${letter}</span>
      <span class="option-text">${escapeHTML(opt)}</span>
    `;
    
    button.addEventListener('click', () => selectOption(idx));
    optionsContainer.appendChild(button);
  });

  // Update headers and progress indicators
  questionIndexLabel.textContent = `Question ${state.currentIndex + 1} of ${QUESTIONS.length}`;
  btnPrev.disabled = state.currentIndex === 0;

  // Change next button text on the last question
  if (state.currentIndex === QUESTIONS.length - 1) {
    btnNext.innerHTML = `<span>Submit Quiz</span><i class="fa-solid fa-paper-plane"></i>`;
    btnNext.classList.add('btn-glow');
  } else {
    btnNext.innerHTML = `<span>Next</span><i class="fa-solid fa-chevron-right"></i>`;
    btnNext.classList.remove('btn-glow');
  }

  updateProgress();
  saveStateToStorage();
}

function selectOption(optionIndex) {
  // Save selection
  state.userAnswers[state.currentIndex] = optionIndex;
  
  // Update Option styling in DOM
  const buttons = optionsContainer.querySelectorAll('.option-btn');
  buttons.forEach((btn, idx) => {
    if (idx === optionIndex) {
      btn.classList.add('selected');
    } else {
      btn.classList.remove('selected');
    }
  });

  updateProgress();
  saveStateToStorage();
}

function updateProgress() {
  const answeredCount = state.userAnswers.filter(ans => ans !== null).length;
  const pct = Math.round((answeredCount / QUESTIONS.length) * 100);
  progressBar.style.width = `${pct}%`;
  progressPercentage.textContent = `${pct}% Complete`;
}

function prevQuestion() {
  if (state.currentIndex > 0) {
    state.currentIndex--;
    renderQuestion();
  }
}

function handleNextButton() {
  // Check if current question has been answered
  if (state.userAnswers[state.currentIndex] === null) {
    showToast("Please select an answer before proceeding.", true);
    return;
  }

  // If last question, submit quiz. Otherwise, go next.
  if (state.currentIndex === QUESTIONS.length - 1) {
    submitQuiz();
  } else {
    state.currentIndex++;
    renderQuestion();
  }
}

function submitQuiz() {
  // Confirm if there are any unanswered questions (safety catch)
  const unanswered = state.userAnswers.filter(ans => ans === null).length;
  if (unanswered > 0) {
    const confirmSubmit = confirm(`You have ${unanswered} unanswered questions. Submit anyway?`);
    if (!confirmSubmit) return;
  }

  // Calculate score
  let correctAnswers = 0;
  QUESTIONS.forEach((q, idx) => {
    if (state.userAnswers[idx] === q.correct) {
      correctAnswers++;
    }
  });

  state.score = correctAnswers;
  stopTimer();
  switchScreen('results');
}

// --- Results Screen Logic ---
function renderResults() {
  // Show score number
  scoreVal.textContent = state.score;

  // SVG Radial Progress Ring Animation
  const radius = scoreRing.r.baseVal.value;
  const circumference = 2 * Math.PI * radius; // ~534.07
  scoreRing.style.strokeDasharray = `${circumference} ${circumference}`;
  
  // Set initial to full circle offset
  scoreRing.style.strokeDashoffset = circumference;
  
  // Animate the fill path
  const percent = (state.score / QUESTIONS.length) * 100;
  const offset = circumference - (percent / 100) * circumference;
  
  setTimeout(() => {
    scoreRing.style.strokeDashoffset = offset;
  }, 150);

  // Customized feedback statements
  let headline = "Good Attempt!";
  let desc = "Keep practicing and you'll master basic atomic structures in no time.";
  
  if (state.score === 10) {
    headline = "Master Atomic Explorer!";
    desc = "Sensational score! You answered every single question correctly. You are fully qualified to claim your Master Certificate.";
  } else if (state.score >= 8) {
    headline = "Outstanding Science Scholar!";
    desc = "Excellent grasp of atomic structure, subatomic charges, and nucleus density. Generate your Certificate of Achievement now!";
  } else if (state.score >= 6) {
    headline = "Certified Explorer!";
    desc = "Well done. You have successfully passed the atomic basics examination and are eligible for a certificate.";
  } else {
    headline = "Keep Exploring!";
    desc = "Atomic physics can be tricky. Review your notes and try again to unlock your certificate.";
  }

  feedbackHeadline.textContent = headline;
  feedbackDesc.textContent = desc;

  // Disable certificate claims for scores under 6 (60% passing grade)
  if (state.score < 6) {
    btnGetCertificate.disabled = true;
    userNameInput.disabled = true;
    userNameInput.placeholder = "Score 60% or higher to unlock";
  } else {
    btnGetCertificate.disabled = false;
    userNameInput.disabled = false;
    userNameInput.placeholder = "e.g., Albert Einstein";
  }
}

// --- Certificate Logic ---
function claimCertificate() {
  const name = userNameInput.value.trim();
  
  // Validate name
  if (!name || name.length < 2) {
    nameErrorMsg.style.display = 'block';
    userNameInput.focus();
    return;
  }
  
  state.userName = name;
  nameErrorMsg.style.display = 'none';
  switchScreen('certificate');
}

function renderCertificate() {
  // Update certificate fields
  certName.textContent = state.userName;
  
  // Formatted Date
  const dateObj = new Date();
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  certDate.textContent = dateObj.toLocaleDateString('en-US', options);

  // Score percent
  const percent = (state.score / QUESTIONS.length) * 100;
  certScore.textContent = `${percent}% (${state.score}/${QUESTIONS.length})`;

  // Unique Certificate Verification ID
  certId.textContent = generateCertificateId(state.userName, state.score);
}

function generateCertificateId(name, score) {
  // Generates a consistent but unique ID based on the user's details and time
  const cleanName = name.replace(/[^a-zA-Z]/g, '').toUpperCase();
  const seedStr = `${cleanName}-${score}-${new Date().getFullYear()}`;
  let hashValue = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hashValue = seedStr.charCodeAt(i) + ((hashValue << 5) - hashValue);
  }
  
  const hex = Math.abs(hashValue).toString(16).toUpperCase().padStart(6, '0');
  const code = hex.substring(0, 6);
  return `AEQ-${code}`;
}

function shareCertificate() {
  const currentUrl = window.location.href.split('?')[0];
  const shareUrl = `${currentUrl}?cert=${encodeURIComponent(certId.textContent)}&name=${encodeURIComponent(state.userName)}&score=${state.score}`;
  
  navigator.clipboard.writeText(shareUrl)
    .then(() => {
      showToast("Verification link copied to clipboard!");
    })
    .catch(err => {
      console.error("Clipboard copy failed: ", err);
      // Fallback
      showToast("Link copy failed. URL is: " + shareUrl, true);
    });
}

function restartQuiz() {
  localStorage.removeItem('atomic_explorer_quiz_state');
  state = {
    currentScreen: 'landing',
    currentIndex: 0,
    userAnswers: Array(QUESTIONS.length).fill(null),
    timerInterval: null,
    timeElapsed: 0,
    score: 0,
    userName: ''
  };
  userNameInput.value = '';
  switchScreen('landing');
}

// --- Helper Functions ---
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

function showToast(message, isWarning = false) {
  toastText.textContent = message;
  
  if (isWarning) {
    toast.style.background = 'rgba(239, 68, 68, 0.95)';
    toast.querySelector('i').className = 'fa-solid fa-circle-exclamation';
    toast.style.boxShadow = '0 8px 30px rgba(239, 68, 68, 0.4)';
  } else {
    toast.style.background = 'rgba(16, 185, 129, 0.95)';
    toast.querySelector('i').className = 'fa-solid fa-circle-check';
    toast.style.boxShadow = '0 8px 30px rgba(16, 185, 129, 0.4)';
  }
  
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}
