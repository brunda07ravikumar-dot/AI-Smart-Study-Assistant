/* StudyMate front-end demo.
   This version works without an AI API. Its summaries/questions are simple demo logic.
   Real AI requires a secure backend; never put a private API key in this browser file. */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const SAMPLE = `Photosynthesis is the process by which green plants make their own food using sunlight. It takes place mainly in the chloroplasts, which contain a green pigment called chlorophyll. Plants take in carbon dioxide through tiny pores called stomata. Water is absorbed by the roots and carried to the leaves. During photosynthesis, plants use light energy to convert water and carbon dioxide into glucose and oxygen. Photosynthesis is important because it provides food for plants and oxygen for many living organisms.`;

let currentEmail = "";
let currentName = "Student";
let stats = { sum: 0, quiz: 0, plan: 0 };
let toastTimer = null;

function toast(message) {
  const element = $("#toast");
  if (!element) return;
  element.textContent = message;
  element.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("on"), 2400);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function storageKey(key) {
  return `studymate_${currentEmail}_${key}`;
}
function saveData(key, value) {
  try { localStorage.setItem(storageKey(key), JSON.stringify(value)); }
  catch { toast("Browser storage is unavailable."); }
}
function loadData(key, fallback) {
  try {
    const value = localStorage.getItem(storageKey(key));
    return value === null ? fallback : JSON.parse(value);
  } catch { return fallback; }
}
function getUsers() {
  try { return JSON.parse(localStorage.getItem("studymate_users") || "{}"); }
  catch { return {}; }
}
function saveUsers(users) {
  try {
    localStorage.setItem("studymate_users", JSON.stringify(users));
    return true;
  } catch { return false; }
}

/* Navigation */
function showView(viewId) {
  const target = document.getElementById(viewId);
  if (!target) return;
  $$(".view").forEach((view) => view.classList.toggle("on", view.id === viewId));
  $$("#nav [data-go]").forEach((button) =>
    button.classList.toggle("on", button.dataset.go === viewId)
  );
  const savedNotes = loadData("notes", "");
  ["sumIn", "qzIn", "iqIn"].forEach((id) => {
    const field = $("#" + id);
    if (field && !field.value && savedNotes) field.value = savedNotes;
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("click", (event) => {
  const navigationButton = event.target.closest("[data-go]");
  if (navigationButton) showView(navigationButton.dataset.go);

  const sampleButton = event.target.closest("[data-sample]");
  if (sampleButton) {
    const field = $("#" + sampleButton.dataset.sample);
    if (field) {
      field.value = SAMPLE;
      saveData("notes", SAMPLE);
      toast("Sample notes added.");
    }
  }

  const chip = event.target.closest("#exChips .chip");
  if (chip) {
    $("#exIn").value = chip.textContent.trim();
    $("#exGo").click();
  }

  const copyButton = event.target.closest(".copy");
  if (copyButton) {
    const output = copyButton.closest(".out");
    if (output && navigator.clipboard) {
      navigator.clipboard.writeText(output.innerText)
        .then(() => toast("Copied to clipboard."))
        .catch(() => toast("Copy was blocked by the browser."));
    } else {
      toast("Copy is not available in this browser.");
    }
  }
});

/* Search */
$("#search").addEventListener("input", (event) => {
  const query = event.target.value.toLowerCase().trim();
  showView("dashboard");
  $$("#cards .tool").forEach((card) => {
    const content = `${card.dataset.k} ${card.innerText}`.toLowerCase();
    card.classList.toggle("hide", Boolean(query) && !content.includes(query));
  });
});
$("#search").addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  const first = $("#cards .tool:not(.hide)");
  if (first && $("#search").value.trim()) showView(first.dataset.go);
  else toast("No matching tool found.");
});

/* Activity counters and account name */
function paintStats() {
  $("#s1").textContent = stats.sum;
  $("#s2").textContent = stats.quiz;
  $("#s3").textContent = stats.plan;
  saveData("stats", stats);
}
function paintName() {
  $("#pname").textContent = currentName;
  $("#pav").textContent = currentName.charAt(0).toUpperCase();
  $("#hello").textContent = `Welcome, ${currentName}!`;
}
$("#profile").addEventListener("click", () => toast(`Signed in as ${currentEmail}`));

/* Notes upload and saving */
$("#sumIn").addEventListener("input", (event) => saveData("notes", event.target.value));
["dragover", "dragenter"].forEach((name) => {
  $("#drop").addEventListener(name, (event) => {
    event.preventDefault();
    $("#drop").classList.add("over");
  });
});
["dragleave", "drop"].forEach((name) => {
  $("#drop").addEventListener(name, (event) => {
    event.preventDefault();
    $("#drop").classList.remove("over");
  });
});
function readNotesFile(file) {
  if (!file) return;
  if (!/\.(txt|md)$/i.test(file.name)) {
    toast("Please upload a .txt or .md file.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    $("#sumIn").value = String(reader.result || "");
    saveData("notes", $("#sumIn").value);
    toast("Notes file loaded.");
  };
  reader.onerror = () => toast("Could not read that file.");
  reader.readAsText(file);
}
$("#drop").addEventListener("click", () => $("#file").click());
$("#drop").addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") $("#file").click();
});
$("#file").addEventListener("change", (event) => readNotesFile(event.target.files[0]));
$("#drop").addEventListener("drop", (event) => readNotesFile(event.dataTransfer.files[0]));

/* Text processing helpers for offline demo mode */
const STOP_WORDS = new Set(("about above after again also because before being between both could does doing during each from have having here into just like many more most much must only other over same should some such than that their them then there these they this those through under very want were what when where which while will with would your using used uses make makes called").split(" "));
function words(text) {
  return (text.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []);
}
function sentences(text) {
  return (text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [])
    .map((sentence) => sentence.trim()).filter((sentence) => sentence.length > 15);
}
function keywordCounts(text) {
  const counts = {};
  words(text).forEach((word) => {
    if (word.length > 3 && !STOP_WORDS.has(word)) counts[word] = (counts[word] || 0) + 1;
  });
  return counts;
}
function keywords(text, limit = 8) {
  const counts = keywordCounts(text);
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, limit);
}
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/* Summary */
$("#sumGo").addEventListener("click", () => {
  const text = $("#sumIn").value.trim();
  if (words(text).length < 20) return toast("Please enter at least 20 words of notes.");
  const count = Number($("#sumLen").value);
  const frequencies = keywordCounts(text);
  const ranked = sentences(text).map((sentence, index) => {
    const score = words(sentence).reduce((sum, word) => sum + (frequencies[word] || 0), 0);
    return { sentence, index, score };
  });
  const selected = ranked.sort((a, b) => b.score - a.score).slice(0, count)
    .sort((a, b) => a.index - b.index).map((item) => item.sentence);
  const keyWords = keywords(text, 6);
  const before = words(text).length;
  const after = words(selected.join(" ")).length;
  $("#sumOut").innerHTML = `
    <div class="outhead"><h2>Summary</h2><button class="copy" type="button">Copy</button></div>
    <ul>${selected.map((line) => `<li>${escapeHTML(line)}</li>`).join("")}</ul>
    <div class="chips">${keyWords.map((word) => `<span class="chip">${escapeHTML(word)}</span>`).join("")}</div>
    <p class="sub">${before} words reduced to ${after} words. Check the summary against your original notes.</p>`;
  stats.sum++;
  paintStats();
});

/* Topic explainer */
const TOPIC_GUIDES = {
  photosynthesis: {
    simple: "Photosynthesis is how green plants make their own food using sunlight, water and carbon dioxide.",
    points: ["It mainly takes place in the chloroplasts.", "Chlorophyll absorbs light energy.", "The process produces glucose and oxygen."],
    example: "A leaf works like a tiny solar-powered kitchen.",
    remember: "Inputs: carbon dioxide + water + light. Outputs: glucose + oxygen."
  },
  gravity: {
    simple: "Gravity is a force that attracts objects with mass towards one another.",
    points: ["Earth's gravity pulls objects towards its centre.", "Gravity keeps planets in orbit around the Sun.", "Near Earth's surface, gravitational acceleration is about 9.8 m/s²."],
    example: "A ball falls to the ground because Earth attracts it.",
    remember: "Gravity is an attractive force between objects with mass."
  },
  "artificial intelligence": {
    simple: "Artificial intelligence (AI) is a field of computing that develops systems able to perform tasks such as recognising patterns and understanding language.",
    points: ["Machine learning is one area of AI.", "AI systems learn patterns from data.", "AI can make mistakes, so important information should be checked."],
    example: "An email filter can learn to identify unwanted messages.",
    remember: "AI systems can assist people, but their output needs checking."
  },
  inflation: {
    simple: "Inflation is a general rise in the prices of goods and services over time.",
    points: ["It is commonly measured as a percentage change in prices.", "It can happen when demand rises or production costs increase.", "Inflation reduces what the same amount of money can buy."],
    example: "If an item rises from ₹20 to ₹22, its price increased by 10%.",
    remember: "Inflation means the general price level is increasing."
  }
};
$("#exGo").addEventListener("click", () => {
  const topic = $("#exIn").value.trim();
  if (!topic) return toast("Please enter a topic first.");
  const guide = TOPIC_GUIDES[topic.toLowerCase()];
  const simple = guide ? guide.simple :
    `${topic} is a topic to study by breaking it into smaller parts. Find its definition, main features, working and uses in real life.`;
  const points = guide ? guide.points : [
    `Write a clear definition of ${topic}.`,
    `Identify the main features or steps of ${topic}.`,
    `Find one example or application of ${topic}.`
  ];
  const example = guide ? guide.example : `Try to find a real-life example of ${topic} from your textbook or class notes.`;
  const remember = guide ? guide.remember : "This is a general study outline, not a verified detailed explanation.";
  $("#exOut").innerHTML = `
    <div class="outhead"><h2>${escapeHTML(topic)}</h2><button class="copy" type="button">Copy</button></div>
    <div class="block"><h3>In simple words</h3><p>${escapeHTML(simple)}</p></div>
    <div class="block"><h3>Key points</h3><ul>${points.map((point) => `<li>${escapeHTML(point)}</li>`).join("")}</ul></div>
    <div class="block"><h3>Example</h3><p>${escapeHTML(example)}</p></div>
    <div class="block"><h3>Remember</h3><p>${escapeHTML(remember)}</p></div>
    ${guide ? "" : '<div class="note">Offline demo: this is a general outline. Connect a real AI service through a backend to explain any topic in detail.</div>'}`;
});

/* Quiz generator: creates simple fill-in-the-blank questions from the notes */
let quizState = { answered: 0, correct: 0, total: 0 };
$("#qzGo").addEventListener("click", () => {
  const text = $("#qzIn").value.trim();
  if (words(text).length < 30) return toast("Please enter at least 30 words of notes.");
  saveData("notes", text);
  const keys = keywords(text, 35);
  const lines = sentences(text).filter((line) => line.length < 240);
  const questions = [];
  for (const line of shuffle(lines)) {
    const answer = keys.find((word) => new RegExp(`\\b${word}\\b`, "i").test(line));
    if (!answer) continue;
    const choices = shuffle([answer, ...shuffle(keys.filter((word) => word !== answer)).slice(0, 3)]);
    if (choices.length < 4) continue;
    questions.push({ question: line.replace(new RegExp(`\\b${answer}\\b`, "i"), "_____"), answer, choices });
    if (questions.length >= Number($("#qzN").value)) break;
  }
  if (!questions.length) return toast("Could not make a quiz. Try longer notes with more key terms.");
  quizState = { answered: 0, correct: 0, total: questions.length };
  $("#qzScore").style.display = "none";
  $("#qzOut").innerHTML = questions.map((item, index) => `
    <div class="q" data-answer="${escapeHTML(item.answer)}">
      <p>${index + 1}. ${escapeHTML(item.question)}</p>
      ${item.choices.map((choice) => `<button type="button" class="opt">${escapeHTML(choice)}</button>`).join("")}
    </div>`).join("");
});
$("#qzOut").addEventListener("click", (event) => {
  const button = event.target.closest(".opt");
  if (!button || button.disabled) return;
  const question = button.closest(".q");
  const answer = question.dataset.answer;
  question.querySelectorAll(".opt").forEach((option) => {
    option.disabled = true;
    if (option.textContent === answer) option.classList.add("right");
  });
  if (button.textContent === answer) quizState.correct++;
  else button.classList.add("wrong");
  quizState.answered++;
  if (quizState.answered === quizState.total) {
    $("#qzScore").style.display = "block";
    $("#qzScore").textContent = `You scored ${quizState.correct} out of ${quizState.total}.`;
    stats.quiz++;
    paintStats();
  }
});

/* Important questions */
$("#iqGo").addEventListener("click", () => {
  const text = $("#iqIn").value.trim();
  if (!text) return toast("Enter some notes or topics first.");
  saveData("notes", text);
  let topics;
  if (text.length < 100 || text.split(",").length > 1) {
    topics = text.split(/[,;\n]+/).map((item) => item.trim()).filter(Boolean).slice(0, 10);
  } else {
    topics = keywords(text, 6).map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  }
  if (!topics.length) return toast("Please enter a few clear topics.");
  const shortQuestions = topics.flatMap((topic) => [
    `Define ${topic}.`,
    `State two important features of ${topic}.`
  ]);
  const longQuestions = topics.map((topic) =>
    `Explain ${topic} in detail with a suitable example.`
  );
  $("#iqOut").innerHTML = `
    <div class="outhead"><h2>Practice questions</h2><button class="copy" type="button">Copy</button></div>
    <div class="qlist">
      <h3><span class="mark">2 marks</span>Short-answer questions</h3>
      <ol>${shortQuestions.map((question) => `<li>${escapeHTML(question)}</li>`).join("")}</ol>
      <h3><span class="mark">10 marks</span>Long-answer questions</h3>
      <ol>${longQuestions.map((question) => `<li>${escapeHTML(question)}</li>`).join("")}</ol>
    </div>
    <p class="note">These are practice questions generated from keywords. They are not guaranteed exam questions.</p>`;
});

/* Study planner */
const COLORS = ["#2563eb", "#0891b2", "#7c3aed", "#db2777", "#ea580c", "#16a34a", "#ca8a04"];
function formatTime(totalMinutes) {
  const minutes = ((totalMinutes % 1440) + 1440) % 1440;
  const hour = Math.floor(minutes / 60);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${(hour % 12) || 12}:${String(minutes % 60).padStart(2, "0")} ${suffix}`;
}
$("#plGo").addEventListener("click", () => {
  const subjects = $("#plSub").value.split(",").map((part) => {
    const [subject, priority] = part.split(":");
    return { name: subject.trim(), weight: Math.min(3, Math.max(1, Number(priority) || 2)) };
  }).filter((subject) => subject.name);
  const hours = Number($("#plH").value);
  const days = Number($("#plD").value);
  if (!subjects.length) return toast("Enter at least one subject.");
  if (!Number.isInteger(hours) || hours < 1 || hours > 8) return toast("Choose 1 to 8 study hours.");
  if (!Number.isInteger(days) || days < 1 || days > 14) return toast("Choose 1 to 14 days.");
  const [startHour, startMinute] = ($("#plT").value || "17:00").split(":").map(Number);
  const blocks = hours;
  const blockLength = Math.floor((hours * 60 - (blocks - 1) * 10) / blocks);
  const totalWeight = subjects.reduce((sum, subject) => sum + subject.weight, 0);
  const credits = subjects.map(() => 0);
  const schedule = [];
  for (let day = 0; day < days; day++) {
    let currentTime = startHour * 60 + startMinute;
    const slots = [];
    for (let block = 0; block < blocks; block++) {
      credits.forEach((_, index) => credits[index] += subjects[index].weight);
      const chosen = credits.indexOf(Math.max(...credits));
      credits[chosen] -= totalWeight;
      slots.push({
        subject: subjects[chosen].name,
        from: formatTime(currentTime),
        to: formatTime(currentTime + blockLength),
        color: COLORS[chosen % COLORS.length]
      });
      currentTime += blockLength + 10;
    }
    const date = new Date();
    date.setDate(date.getDate() + day);
    schedule.push({
      date: date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
      slots
    });
  }
  $("#plOut").innerHTML = `
    <div class="outhead"><h2>Your ${days}-day timetable</h2><button class="copy" type="button">Copy</button></div>
    <div class="days">${schedule.map((day) => `
      <div class="day"><h3>${day.date}</h3>
        ${day.slots.map((slot, index) => `
          <div class="slot" style="border-color:${slot.color}"><b>${escapeHTML(slot.subject)}</b>${slot.from} – ${slot.to}</div>
          ${index < day.slots.length - 1 ? '<div class="brk">10 minute break</div>' : ""}`).join("")}
      </div>`).join("")}
    </div>`;
  stats.plan++;
  paintStats();
});

/* Focus timer */
let secondsRemaining = 25 * 60;
let timerId = null;
function paintClock() {
  $("#clock").textContent = `${String(Math.floor(secondsRemaining / 60)).padStart(2, "0")}:${String(secondsRemaining % 60).padStart(2, "0")}`;
}
$("#fgo").addEventListener("click", () => {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
    $("#fgo").textContent = "Resume";
    return;
  }
  $("#fgo").textContent = "Pause";
  timerId = setInterval(() => {
    secondsRemaining--;
    paintClock();
    if (secondsRemaining <= 0) {
      clearInterval(timerId);
      timerId = null;
      secondsRemaining = 25 * 60;
      paintClock();
      $("#fgo").textContent = "Start";
      toast("Focus session complete. Take a short break.");
    }
  }, 1000);
});
$("#frs").addEventListener("click", () => {
  if (timerId) clearInterval(timerId);
  timerId = null;
  secondsRemaining = 25 * 60;
  paintClock();
  $("#fgo").textContent = "Start";
});

/* Login and sign-up.
   This is only a classroom front-end demonstration, not secure production authentication. */
let authMode = "login";
function setAuthMode(mode) {
  authMode = mode;
  $("#auth").classList.toggle("signup", mode === "signup");
  $$(".tabs button").forEach((button) => button.classList.toggle("on", button.dataset.mode === mode));
  $("#authTitle").textContent = mode === "signup" ? "Create your account" : "Welcome back";
  $("#authSub").textContent = mode === "signup" ? "Create an account to start studying." : "Log in to continue studying.";
  $("#authBtn").textContent = mode === "signup" ? "Create account" : "Log in";
  $("#aPass").autocomplete = mode === "signup" ? "new-password" : "current-password";
  $("#authErr").textContent = "";
}
$$(".tabs button").forEach((button) => button.addEventListener("click", () => setAuthMode(button.dataset.mode)));

function startApp(email, user) {
  currentEmail = email;
  currentName = user.name || "Student";
  stats = loadData("stats", { sum: 0, quiz: 0, plan: 0 });
  paintStats();
  paintName();
  $("#auth").classList.add("hide");
  showView("dashboard");
}

$("#authForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const email = $("#aEmail").value.trim().toLowerCase();
  const password = $("#aPass").value;
  const fullName = $("#aName").value.trim();
  const error = $("#authErr");
  error.textContent = "";

  if (authMode === "signup" && !fullName) {
    error.textContent = "Please enter your full name.";
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    error.textContent = "Please enter a valid email address.";
    return;
  }
  if (password.length < 6) {
    error.textContent = "Password must contain at least 6 characters.";
    return;
  }

  const users = getUsers();
  if (authMode === "signup") {
    if (users[email]) {
      error.textContent = "This email is already registered. Please log in.";
      return;
    }
    // Demo only: plain-text password storage is not safe for real accounts.
    users[email] = { name: fullName, password };
    if (!saveUsers(users)) {
      error.textContent = "Could not save the account. Check browser storage settings.";
      return;
    }
  } else if (!users[email] || users[email].password !== password) {
    error.textContent = "Email or password is incorrect. If you are new, choose Sign up.";
    return;
  }

  try { localStorage.setItem("studymate_session", email); }
  catch {
    error.textContent = "Could not save your session in this browser.";
    return;
  }
  $("#aPass").value = "";
  startApp(email, users[email]);
});

$("#logout").addEventListener("click", () => {
  try { localStorage.removeItem("studymate_session"); } catch {}
  if (timerId) clearInterval(timerId);
  timerId = null;
  $("#auth").classList.remove("hide");
  $("#authForm").reset();
  setAuthMode("login");
  toast("You have logged out.");
});

(function initializeApp() {
  try {
    const email = localStorage.getItem("studymate_session");
    const users = getUsers();
    if (email && users[email]) startApp(email, users[email]);
  } catch {
    // The login screen remains visible if browser storage is disabled.
  }
})();
