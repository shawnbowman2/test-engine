// JavaScript logic moved from index.html (module)

// --- DOM Elements ---
const setupView = document.getElementById('setup-view');
const testView = document.getElementById('test-view');
const resultsView = document.getElementById('results-view');

const jsonTextarea = document.getElementById('json-textarea');
const fileInput = document.getElementById('file-input');
const timerHours = document.getElementById('timer-hours');
const timerMinutes = document.getElementById('timer-minutes');
const timerSeconds = document.getElementById('timer-seconds');
const startButton = document.getElementById('start-button');
const clearDataButton = document.getElementById('clear-data-button');
const dataStatus = document.getElementById('data-status');
const messageBox = document.getElementById('message-box');

const timerDisplay = document.getElementById('timer-display');
const progressDisplay = document.getElementById('progress-display');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const nextButton = document.getElementById('next-button');
const prevButton = document.getElementById('prev-button');

const scoreDisplay = document.getElementById('score-display');
const scoreDetails = document.getElementById('score-details');
const reviewButton = document.getElementById('review-button');
const reviewContainer = document.getElementById('review-container');
const reviewContent = document.getElementById('review-content');
const retakeButton = document.getElementById('retake-button');
const loadNewButton = document.getElementById('load-new-button');


// --- State Variables ---
let currentQuestionSet = [];
let userAnswers = [];
let currentQuestionIndex = 0;
let timerInterval = null;
let finalMissedQuestions = []; // To store missed questions for review


// --- Constants ---
const LS_QUESTIONS = 'questionSet';
const LS_TIMER = 'timerSetting';
const LS_ANSWERS = 'userAnswers';
const LS_INDEX = 'currentQuestionIndex';
const LS_END_TIME = 'testEndTime';


// --- Helper Functions ---

/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} str
 * @returns {string} - HTML-escaped string
 */
function escapeHtml(str) {
  if (typeof str !== 'string') return str;
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Shows a specific view and hides others.
 * @param {'setup' | 'test' | 'results'} viewName
 */
function showView(viewName) {
  setupView.classList.add('hidden');
  testView.classList.add('hidden');
  resultsView.classList.add('hidden');

  if (viewName === 'setup') {
    setupView.classList.remove('hidden');
  } else if (viewName === 'test') {
    testView.classList.remove('hidden');
  } else if (viewName === 'results') {
    resultsView.classList.remove('hidden');
  }
}


/**
 * Displays a message to the user.
 * @param {string} message
 * @param {'success' | 'error'} type
 */
function showMessage(message, type) {
  messageBox.classList.remove('hidden', 'bg-green-100', 'text-green-800', 'bg-red-100', 'text-red-800');
  if (type === 'success') {
    messageBox.classList.add('bg-green-100', 'text-green-800');
  } else {
    messageBox.classList.add('bg-red-100', 'text-red-800');
  }
  messageBox.textContent = message;
}


/**
 * Updates the data status message and clear button visibility.
 */
function updateDataStatus() {
  const storedQuestions = localStorage.getItem(LS_QUESTIONS);
  const storedTimer = localStorage.getItem(LS_TIMER);

  if (storedTimer) {
    try {
      // Parse stored timer (in seconds) and restore to H:M:S fields
      const totalSeconds = parseInt(storedTimer);
      if (!isNaN(totalSeconds)) {
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        timerHours.value = hours;
        timerMinutes.value = minutes;
        timerSeconds.value = seconds;
      }
    } catch (e) {
      console.error('updateDataStatus: Error parsing stored timer', e);
    }
  }

  if (storedQuestions) {
    try {
      const questions = JSON.parse(storedQuestions);
      dataStatus.textContent = `Loaded ${questions.length} questions.`;
      clearDataButton.classList.remove('hidden');
    } catch (e) {
      console.error('updateDataStatus: Error parsing stored questions', e);
      dataStatus.textContent = "Error: Loaded data is corrupt.";
      clearDataButton.classList.remove('hidden');
    }
  } else {
    dataStatus.textContent = "No question set loaded.";
    clearDataButton.classList.add('hidden');
  }
}


/**
 * Validates and saves the question set.
 * @param {string} jsonString
 * @returns {boolean} - True if successful, false otherwise.
 */
function validateAndSaveQuestions(jsonString) {
  if (!jsonString) return false;

  try {
    const data = JSON.parse(jsonString);
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("Data must be a non-empty array.");
    }
    // Check first question for correct structure
    if (!data[0].question || !data[0].options || data[0].answer_index === undefined) {
      throw new Error("Question format is incorrect. See README.");
    }
    
    localStorage.setItem(LS_QUESTIONS, jsonString);
    console.debug('validateAndSaveQuestions: saved questionSet, length=', data.length);
    updateDataStatus();
    showMessage(`Successfully loaded ${data.length} questions.`, 'success');
    return true;
  } catch (error) {
    console.error('validateAndSaveQuestions: parse error', error);
    showMessage(`Error parsing JSON: ${error.message}`, 'error');
    return false;
  }
}


/**
 * Clears all "Test Run State" data from Local Storage.
 */
function clearTestRunState() {
  localStorage.removeItem(LS_ANSWERS);
  localStorage.removeItem(LS_INDEX);
  localStorage.removeItem(LS_END_TIME);
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}


// --- Test Logic Functions ---

/**
 * Loads and displays a specific question.
 * @param {number} index
 */
function loadQuestion(index) {
  if (!currentQuestionSet || currentQuestionSet.length === 0) return;

  const question = currentQuestionSet[index];
  questionText.textContent = question.question;
  
  // Clear old options
  optionsContainer.innerHTML = '';
  
  // Create new options
  question.options.forEach((option, optionIndex) => {
    const div = document.createElement('div');
    div.className = "p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer";
    
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'option';
    input.value = optionIndex;
    input.id = `option-${optionIndex}`;
    input.checked = (userAnswers[index] === optionIndex);


    const label = document.createElement('label');
    label.htmlFor = `option-${optionIndex}`;
    label.textContent = option;
    label.className = "ml-3 text-lg text-gray-700 w-full";

    div.appendChild(input);
    div.appendChild(label);
    
    // Click anywhere on the div to check the radio
    div.addEventListener('click', () => {
      input.checked = true;
    });
    
    optionsContainer.appendChild(div);
  });


  // Update progress
  progressDisplay.textContent = `${index + 1} / ${currentQuestionSet.length}`;


  // Update button states
  prevButton.disabled = (index === 0);
  prevButton.classList.toggle('opacity-50', index === 0);
  
  if (index === currentQuestionSet.length - 1) {
    nextButton.textContent = "Finish Test";
  } else {
    nextButton.textContent = "Next";
  }
}


/**
 * Saves the currently selected answer.
 */
function saveCurrentAnswer() {
  const selectedOption = optionsContainer.querySelector('input[name="option"]:checked');
  if (selectedOption) {
    userAnswers[currentQuestionIndex] = parseInt(selectedOption.value);
  } else {
    userAnswers[currentQuestionIndex] = undefined; // Mark as unanswered
  }
  localStorage.setItem(LS_ANSWERS, JSON.stringify(userAnswers));
}


/**
 * Starts the countdown timer.
 */
function startTimer() {
  const endTimeString = localStorage.getItem(LS_END_TIME);
  if (!endTimeString) return;
  
  const endTime = Number(endTimeString);
  if (!endTime || isNaN(endTime)) return;

  function updateDisplay() {
    const now = Date.now();
    const timeLeft = Math.max(0, endTime - now);
    
    if (timeLeft === 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      finishTest();
      return;
    }

    const totalMinutes = Math.floor(timeLeft / 1000 / 60);
    const seconds = Math.floor((timeLeft / 1000) % 60);
    
    timerDisplay.textContent = `${totalMinutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  if (timerInterval) {
    clearInterval(timerInterval);
  }
  updateDisplay(); // Run once immediately
  timerInterval = setInterval(updateDisplay, 1000);
}


/**
 * Finishes the test, calculates score, and shows results.
 */
function finishTest() {
  // Stop timer and clear test run state
  clearTestRunState();

  // Calculate score
  let correctAnswers = 0;
  finalMissedQuestions = []; // Reset for this run

  currentQuestionSet.forEach((question, index) => {
    if (question.answer_index === userAnswers[index]) {
      correctAnswers++;
    } else {
      // Store details for review
      finalMissedQuestions.push({
        ...question,
        userAnswer: userAnswers[index] !== undefined ? question.options[userAnswers[index]] : "Unanswered"
      });
    }
  });

  const totalQuestions = currentQuestionSet.length;
  const scorePercentage = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;

  // Display score
  scoreDisplay.textContent = `${scorePercentage}%`;
  scoreDetails.textContent = `(${correctAnswers} / ${totalQuestions} correct)`;

  // Hide review section until button is clicked
  reviewContainer.classList.add('hidden');
  reviewButton.textContent = "Review Answers";

  // Show results view
  showView('results');
}


/**
 * Populates and displays the review section for missed questions.
 */
function displayReview() {
  if (finalMissedQuestions.length === 0) {
    reviewContent.innerHTML = '<p class="text-lg text-gray-600">Great job, you didn\'t miss any questions!</p>';
  } else {
    reviewContent.innerHTML = finalMissedQuestions.map((q, index) => `
                    <div class="p-4 border border-gray-200 rounded-lg bg-white">
                        <p class="text-lg font-semibold mb-2">${index + 1}. ${escapeHtml(q.question)}</p>
                        <ul class="list-disc list-inside space-y-2 mb-4">
                            ${q.options.map((opt, i) => `
                                <li class="${i === q.answer_index ? 'text-green-700 font-bold' : ''}">
                                    ${escapeHtml(opt)} ${i === q.answer_index ? ' (Correct Answer)' : ''}
                                </li>`).join('')}
                        </ul>
                        <p class="p-2 rounded ${q.userAnswer === q.options[q.answer_index] ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
                            <strong>Your Answer:</strong> ${escapeHtml(q.userAnswer)}
                        </p>
                    </div>
                `).join('');
  }
  reviewContainer.classList.remove('hidden');
}


/**
 * Main function to initialize a new test run.
 */
function startNewTestRun() {
  const storedQuestions = localStorage.getItem(LS_QUESTIONS);
  const storedTimer = localStorage.getItem(LS_TIMER);

  console.debug('startNewTestRun: storedQuestions length=', storedQuestions?.length, 'storedTimer=', storedTimer);

  if (!storedQuestions) {
    console.error('startNewTestRun: no questions loaded');
    showMessage("No question set is loaded. Please load questions first.", "error");
    return;
  }
  if (!storedTimer || parseInt(storedTimer) <= 0) {
    console.error('startNewTestRun: invalid timer', storedTimer);
    showMessage("Please set a valid timer (greater than 0).", "error");
    return;
  }

  try {
    currentQuestionSet = JSON.parse(storedQuestions);
    console.debug('startNewTestRun: parsed questions, count=', currentQuestionSet.length);
  } catch (e) {
    console.error('startNewTestRun: JSON parse error', e);
    showMessage("Failed to load questions: Data is corrupt.", "error");
    return;
  }

  // Clear any old run state
  clearTestRunState();

  // Initialize new run state
  userAnswers = new Array(currentQuestionSet.length).fill(undefined);
  currentQuestionIndex = 0;
  // storedTimer is in seconds, convert to milliseconds
  const endTime = Date.now() + (parseInt(storedTimer) * 1000);
  
  localStorage.setItem(LS_ANSWERS, JSON.stringify(userAnswers));
  localStorage.setItem(LS_INDEX, '0');
  localStorage.setItem(LS_END_TIME, endTime.toString());

  console.debug('startNewTestRun: initialized test state, endTime=', endTime);

  // Start test
  loadQuestion(0);
  startTimer();
  showView('test');
}


// --- Event Listeners ---

// On Page Load
document.addEventListener('DOMContentLoaded', () => {
  updateDataStatus();
  console.debug('DOMContentLoaded: updateDataStatus() called');

  // Check if a test is in progress and resume
  const testEndTime = localStorage.getItem(LS_END_TIME);
  if (testEndTime && Number(testEndTime) > Date.now()) {
    // Resume test
    try {
      currentQuestionSet = JSON.parse(localStorage.getItem(LS_QUESTIONS));
      userAnswers = JSON.parse(localStorage.getItem(LS_ANSWERS));
      currentQuestionIndex = parseInt(localStorage.getItem(LS_INDEX));
      
      if (!currentQuestionSet || !userAnswers || isNaN(currentQuestionIndex)) {
        throw new Error("Corrupt test data.");
      }
      
      loadQuestion(currentQuestionIndex);
      startTimer();
      showView('test');
    } catch (e) {
      // If resume fails, clear state and go to setup
      clearTestRunState();
      updateDataStatus();
      showView('setup');
    }
  } else {
    // No test in progress, clear any lingering run state
    clearTestRunState();
    showView('setup');
  }
});


// Setup View: File Input
fileInput.addEventListener('change', (event) => {
  const file = event.target.files[0];
  console.debug('fileInput changed, file=', file?.name);
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const text = e.target.result;
    console.debug('fileInput: file read, size=', text.length, 'name=', file.name);
    validateAndSaveQuestions(text);
    // Clear the other input to avoid confusion
    jsonTextarea.value = '';
  };
  reader.onerror = () => {
    console.error('fileInput: file read error');
    showMessage("Error reading file.", "error");
  };
  reader.readAsText(file);
});


// Setup View: Start Button
startButton.addEventListener('click', () => {
  // Hide any previous messages
  messageBox.classList.add('hidden');
  console.debug('startButton clicked');

  // 1. Save Question Data (if pasted)
  const pastedJson = jsonTextarea.value.trim();
  console.debug('pastedJson length=', pastedJson.length);
  if (pastedJson) {
    console.debug('startButton: validating pasted JSON');
    const success = validateAndSaveQuestions(pastedJson);
    if (!success) {
      console.error('startButton: JSON validation failed');
      return; // Stop if validation fails
    }
  }

  // 2. Calculate and Save Timer Setting (in total seconds)
  const hours = parseInt(timerHours.value) || 0;
  const minutes = parseInt(timerMinutes.value) || 0;
  const seconds = parseInt(timerSeconds.value) || 0;
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;

  console.debug('startButton clicked; hours=', hours, 'minutes=', minutes, 'seconds=', seconds, 'totalSeconds=', totalSeconds);

  if (totalSeconds > 0) {
    localStorage.setItem(LS_TIMER, totalSeconds.toString());
    console.debug('startButton: saved timer to localStorage, LS_TIMER=', localStorage.getItem(LS_TIMER));
  } else {
    console.error('startButton: timer validation failed');
    showMessage("Please set a valid timer (greater than 0).", "error");
    return;
  }

  // 3. Start the test run
  console.debug('startButton: calling startNewTestRun; localStorage timerSetting=', localStorage.getItem(LS_TIMER));
  startNewTestRun();
});


// Setup View: Clear Data Button
clearDataButton.addEventListener('click', () => {
  if (confirm("Are you sure you want to clear the loaded question set?")) {
    localStorage.removeItem(LS_QUESTIONS);
    updateDataStatus();
    showMessage("Question set cleared.", "success");
  }
});


// Test View: Next Button
nextButton.addEventListener('click', () => {
  saveCurrentAnswer();

  if (currentQuestionIndex < currentQuestionSet.length - 1) {
    currentQuestionIndex++;
    localStorage.setItem(LS_INDEX, currentQuestionIndex.toString());
    loadQuestion(currentQuestionIndex);
  } else {
    // This is the "Finish" button
    finishTest();
  }
});


// Test View: Previous Button
prevButton.addEventListener('click', () => {
  if (currentQuestionIndex > 0) {
    saveCurrentAnswer();
    currentQuestionIndex--;
    localStorage.setItem(LS_INDEX, currentQuestionIndex.toString());
    loadQuestion(currentQuestionIndex);
  }
});


// Results View: Review Button
reviewButton.addEventListener('click', () => {
  if (reviewContainer.classList.contains('hidden')) {
    displayReview();
    reviewButton.textContent = "Hide Review";
  } else {
    reviewContainer.classList.add('hidden');
    reviewButton.textContent = "Review Answers";
  }
});


// Results View: Retake Button
retakeButton.addEventListener('click', () => {
  // Starts a new run using the *same* settings from Local Storage
  startNewTestRun();
});


// Results View: Load New Set Button
loadNewButton.addEventListener('click', () => {
  // Go back to setup, data is still there
  updateDataStatus();
  showView('setup');
});

