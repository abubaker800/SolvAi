// ─── Config ───────────────────────────────────────────────────────────────────
const API = "http://localhost:3001/api";

// ─── State ────────────────────────────────────────────────────────────────────
let currentLang = "roman-urdu";
let currentTab = "yt";
let currentSubject = "general";
let fullAnswerText = "";
let chatHistory = [];
let imageFile = null;
let isSpeaking = false;
let isDark = false;

// ─── UI Strings ───────────────────────────────────────────────────────────────
const STRINGS = {
  "roman-urdu": {
    heroTitle: 'Apna <span>AI Professor</span><br />hamesha available',
    heroSub: "YouTube link, photo, ya seedha question — AI step-by-step samjhayega",
    tabYt: "▶ YouTube", tabDirect: "✏️ Direct", tabPhoto: "📷 Photo",
    ytPlaceholder: "YouTube link paste karein...",
    questionPlaceholder: "Apna question yahan likhein...",
    solveBtn: "AI se samjhwao", solvingBtn: "Soch raha hai...",
    answerLabel: "🎓 AI Professor ka jawab",
    voiceListen: "Suno", voiceStop: "Rokein",
    copyBtn: "Copy", copiedBtn: "Copied!", pdfBtn: "PDF", shareBtn: "Share",
    chatLabel: "💬 Aur samajhna hai? Poochein",
    chatPlaceholder: "Kuch aur poochein...",
    uploadLabel: "Question ki photo upload karein",
    uploadSub: "click karein ya drag karein",
    alertEmpty: "Pehle question likhein ya photo upload karein!",
    errorPrefix: "Masla aaya: ", errorRetry: "Masla aaya, dobara try karein.",
    secQuestion: "❓ Sawal kya hai", secFormula: "📐 Formula / Tareeqa",
    secSteps: "🔢 Hal ke Marhale", secAnswer: "✅ Jawab",
  },
  "roman-hindi": {
    heroTitle: 'Apna <span>AI Professor</span><br />hamesha available',
    heroSub: "YouTube link, photo, ya seedha sawaal — AI step-by-step samjhayega",
    tabYt: "▶ YouTube", tabDirect: "✏️ Direct", tabPhoto: "📷 Photo",
    ytPlaceholder: "YouTube link paste karein...",
    questionPlaceholder: "Apna sawaal yahan likhein...",
    solveBtn: "AI se samjhwao", solvingBtn: "Soch raha hai...",
    answerLabel: "🎓 AI Professor ka jawab",
    voiceListen: "Suno", voiceStop: "Rokein",
    copyBtn: "Copy", copiedBtn: "Copied!", pdfBtn: "PDF", shareBtn: "Share",
    chatLabel: "💬 Aur samajhna hai? Poochein",
    chatPlaceholder: "Kuch aur poochein...",
    uploadLabel: "Sawaal ki photo upload karein",
    uploadSub: "click karein ya drag karein",
    alertEmpty: "Pehle sawaal likhein ya photo upload karein!",
    errorPrefix: "Dikkat aayi: ", errorRetry: "Dikkat aayi, dobara try karein.",
    secQuestion: "❓ Sawaal kya hai", secFormula: "📐 Formula / Tareeqa",
    secSteps: "🔢 Hal ke Charan", secAnswer: "✅ Uttar",
  },
  english: {
    heroTitle: 'Your <span>AI Professor</span><br />always available',
    heroSub: "YouTube link, photo, or direct question — AI explains step by step",
    tabYt: "▶ YouTube", tabDirect: "✏️ Direct", tabPhoto: "📷 Photo",
    ytPlaceholder: "Paste YouTube link here...",
    questionPlaceholder: "Type your question here...",
    solveBtn: "Ask AI to Explain", solvingBtn: "Thinking...",
    answerLabel: "🎓 AI Professor's Answer",
    voiceListen: "Listen", voiceStop: "Stop",
    copyBtn: "Copy", copiedBtn: "Copied!", pdfBtn: "PDF", shareBtn: "Share",
    chatLabel: "💬 Want more detail? Ask here",
    chatPlaceholder: "Ask a follow-up question...",
    uploadLabel: "Upload a photo of your question",
    uploadSub: "click or drag here",
    alertEmpty: "Please write a question or upload a photo first!",
    errorPrefix: "Error: ", errorRetry: "Something went wrong. Please try again.",
    secQuestion: "❓ What is Asked", secFormula: "📐 Formula / Method",
    secSteps: "🔢 Solution Steps", secAnswer: "✅ Final Answer",
  },
};

function t(key) {
  return (STRINGS[currentLang] || STRINGS["roman-urdu"])[key] || key;
}

function applyLangUI() {
  const s = STRINGS[currentLang];
  document.getElementById("hero-title").innerHTML = s.heroTitle;
  document.getElementById("hero-sub").textContent = s.heroSub;
  document.getElementById("tab-yt").textContent = s.tabYt;
  document.getElementById("tab-direct").textContent = s.tabDirect;
  document.getElementById("tab-photo").textContent = s.tabPhoto;
  const ytLink = document.getElementById("yt-link");
  if (ytLink) ytLink.placeholder = s.ytPlaceholder;
  document.getElementById("question-box").placeholder = s.questionPlaceholder;
  document.getElementById("solve-btn-text").textContent = s.solveBtn;
  document.getElementById("answer-label").textContent = s.answerLabel;
  document.getElementById("copy-btn-text").textContent = s.copyBtn;
  document.getElementById("pdf-btn-text").textContent = s.pdfBtn;
  document.getElementById("share-btn-text").textContent = s.shareBtn;
  document.getElementById("chat-label").textContent = s.chatLabel;
  document.getElementById("chat-input").placeholder = s.chatPlaceholder;
  const ul = document.getElementById("upload-label");
  if (ul) ul.textContent = s.uploadLabel;
  const us = document.getElementById("upload-sub");
  if (us) us.textContent = s.uploadSub;
}

function setLang(lang, el) {
  currentLang = lang;
  document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("active"));
  el.classList.add("active");
  applyLangUI();
}

function setTab(tab, el) {
  currentTab = tab;
  document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
  el.classList.add("active");
  ["yt", "direct", "photo"].forEach((id) =>
    document.getElementById(id + "-section").classList.add("hidden")
  );
  document.getElementById(tab + "-section").classList.remove("hidden");
}

function setSubject(subj, el) {
  currentSubject = subj;
  document.querySelectorAll(".subj-btn").forEach((b) => b.classList.remove("active"));
  el.classList.add("active");
}

function toggleDark() {
  isDark = !isDark;
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  document.getElementById("dark-btn").textContent = isDark ? "☀️" : "🌙";
}

function handleImage(input) {
  const file = input.files[0];
  if (!file) return;
  imageFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    const prev = document.getElementById("img-preview");
    prev.src = e.target.result;
    prev.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

function showLoading(containerId) {
  document.getElementById(containerId).innerHTML =
    '<div class="loading"><span></span><span></span><span></span></div>';
}

// ─── Parse structured AI response into sections ───────────────────────────────
function parseAnswerSections(text) {
  const MARKERS = ["##QUESTION##", "##FORMULA##", "##STEPS##", "##ANSWER##"];
  const LABELS  = ["secQuestion",  "secFormula",  "secSteps",  "secAnswer"];
  const COLORS  = ["section-question", "section-formula", "section-steps", "section-answer"];

  const sections = [];
  let remaining = text;

  // Split on known markers
  for (let i = 0; i < MARKERS.length; i++) {
    const marker = MARKERS[i];
    const idx = remaining.indexOf(marker);
    if (idx === -1) continue;

    // Find where this section ends (start of next marker or end of string)
    let endIdx = remaining.length;
    for (let j = i + 1; j < MARKERS.length; j++) {
      const nextIdx = remaining.indexOf(MARKERS[j], idx + marker.length);
      if (nextIdx !== -1) { endIdx = nextIdx; break; }
    }

    const content = remaining.slice(idx + marker.length, endIdx).trim();
    if (content) {
      sections.push({ label: LABELS[i], colorClass: COLORS[i], content });
    }
  }

  // Fallback: no markers found — render as plain steps
  if (sections.length === 0) {
    sections.push({ label: null, colorClass: "section-plain", content: text });
  }

  return sections;
}

// ─── Render answer with headings ──────────────────────────────────────────────
function renderAnswer(text, containerId = "steps-container") {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  const sections = parseAnswerSections(text);

  sections.forEach((sec, secIdx) => {
    const wrapper = document.createElement("div");
    wrapper.className = `answer-section ${sec.colorClass}`;

    // Section heading
    if (sec.label) {
      const heading = document.createElement("div");
      heading.className = "section-heading";
      heading.textContent = t(sec.label);
      wrapper.appendChild(heading);
    }

    // Section body — for STEPS, render numbered lines; others render as paragraph
    const body = document.createElement("div");
    body.className = "section-body";

    const isSteps = sec.label === "secSteps" || sec.label === null;

    if (isSteps) {
      // Parse numbered lines
      const lines = sec.content
        .split("\n")
        .map((l) => l.replace(/^\d+\.\s*/, "").replace(/^-\s*/, "").trim())
        .filter((l) => l.length > 0);

      lines.forEach((line, i) => {
        const row = document.createElement("div");
        row.className = "step";
        row.innerHTML = `<div class="step-num">${i + 1}</div><div class="step-text" id="step-${secIdx}-${i}"></div>`;
        body.appendChild(row);
      });
      wrapper.appendChild(body);
      container.appendChild(wrapper);

      // Animate steps after DOM is set
      let delay = secIdx * 200;
      lines.forEach((line, i) => {
        animateText(`step-${secIdx}-${i}`, line, delay);
        delay += line.split(" ").length * 30 + 80;
      });
    } else {
      // Paragraph text — animate it
      const p = document.createElement("div");
      p.className = "section-text";
      p.id = `sec-text-${secIdx}`;
      body.appendChild(p);
      wrapper.appendChild(body);
      container.appendChild(wrapper);
      animateText(`sec-text-${secIdx}`, sec.content, secIdx * 200);
    }
  });
}

// ─── Word-by-word typing animation ───────────────────────────────────────────
function animateText(elId, text, delayMs) {
  setTimeout(() => {
    const el = document.getElementById(elId);
    if (!el) return;
    const words = text.split(" ");
    let i = 0;
    const iv = setInterval(() => {
      if (i < words.length) {
        el.textContent += (i > 0 ? " " : "") + words[i++];
      } else {
        clearInterval(iv);
      }
    }, 30);
  }, delayMs);
}

// ─── Render plain chat reply (with optional section markers) ──────────────────
function renderChatReply(el, text) {
  // If reply has markers, use full render; else just animate as plain text
  if (text.includes("##QUESTION##") || text.includes("##STEPS##")) {
    el.innerHTML = "";
    const mini = document.createElement("div");
    mini.style.width = "100%";
    el.appendChild(mini);
    // Simplified inline render for chat
    const sections = parseAnswerSections(text);
    sections.forEach((sec) => {
      if (sec.label) {
        const h = document.createElement("div");
        h.className = "chat-section-heading";
        h.textContent = t(sec.label);
        mini.appendChild(h);
      }
      const p = document.createElement("div");
      p.textContent = sec.content;
      mini.appendChild(p);
    });
  } else {
    el.textContent = "";
    const words = text.split(" ");
    let i = 0;
    const iv = setInterval(() => {
      if (i < words.length) {
        el.textContent += (i > 0 ? " " : "") + words[i++];
      } else {
        clearInterval(iv);
      }
    }, 40);
  }
}

// ─── Main solve ───────────────────────────────────────────────────────────────
async function solveQuestion() {
  const question = document.getElementById("question-box").value.trim();
  const ytLinkEl = document.getElementById("yt-link");
  const ytLink = ytLinkEl ? ytLinkEl.value.trim() : "";

  if (!question && !imageFile) { alert(t("alertEmpty")); return; }

  const btn = document.getElementById("solve-btn");
  btn.disabled = true;
  document.getElementById("solve-btn-text").textContent = t("solvingBtn");
  document.getElementById("answer-section").classList.remove("hidden");
  showLoading("steps-container");

  // ── YouTube tab: block if no transcript ──────────────────────────
  if (currentTab === "yt" && ytLink) {
    showLoading("steps-container");
    document.getElementById("steps-container").innerHTML =
      '<div class="loading"><span></span><span></span><span></span></div>';

    const checkRes = await fetch(`${API}/check-transcript`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ytLink }),
    });
    const checkData = await checkRes.json();

    if (!checkData.available) {
      document.getElementById("steps-container").innerHTML =
        `<div class="error-box">
          ⚠️ <strong>Transcript not avaliable </strong><br><br>
        </div>`;
      btn.disabled = false;
      document.getElementById("solve-btn-text").textContent = t("solveBtn");
      return;
    }
  }
  // ─────────────────────────────────────────────────────────────────

  const formData = new FormData();
  formData.append("question", question);
  formData.append("ytLink", ytLink);
  formData.append("lang", currentLang);
  formData.append("subject", currentSubject);
  if (imageFile) formData.append("image", imageFile);

  try {
    const res = await fetch(`${API}/solve`, { method: "POST", body: formData });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    fullAnswerText = data.answer;
    chatHistory = [
      { role: "user", content: question || "Image wala question" },
      { role: "assistant", content: fullAnswerText },
    ];
    renderAnswer(fullAnswerText);
  } catch (err) {
    document.getElementById("steps-container").innerHTML =
      `<div class="error-box">⚠️ ${t("errorPrefix")}${err.message}</div>`;
  }

  btn.disabled = false;
  document.getElementById("solve-btn-text").textContent = t("solveBtn");
}
// ─── Voice ────────────────────────────────────────────────────────────────────
function toggleVoice() { isSpeaking ? stopSpeech() : speakAnswer(); }

function speakAnswer() {
  if (!fullAnswerText) return;
  stopSpeech();
  // Strip markers for speech
  const cleanText = fullAnswerText
    .replace(/##\w+##/g, ". ")
    .replace(/\s+/g, " ")
    .trim();
  const utter = new SpeechSynthesisUtterance(cleanText);
  const voices = speechSynthesis.getVoices();
  const langCode = currentLang === "english" ? "en" : currentLang === "roman-hindi" ? "hi" : "ur";
  const match = voices.find((v) => v.lang.startsWith(langCode));
  if (match) utter.voice = match;
  utter.lang = langCode === "ur" ? "ur-PK" : langCode === "hi" ? "hi-IN" : "en-US";
  utter.rate = 0.9;
  isSpeaking = true;
  const btn = document.getElementById("voice-btn");
  btn.classList.add("speaking");
  btn.innerHTML = `⏹ <span id="voice-btn-text">${t("voiceStop")}</span>`;
  utter.onend = () => {
    isSpeaking = false;
    btn.classList.remove("speaking");
    btn.innerHTML = `🔊 <span id="voice-btn-text">${t("voiceListen")}</span>`;
  };
  speechSynthesis.speak(utter);
}

function stopSpeech() {
  speechSynthesis.cancel();
  isSpeaking = false;
  const btn = document.getElementById("voice-btn");
  if (btn) {
    btn.classList.remove("speaking");
    btn.innerHTML = `🔊 <span id="voice-btn-text">${t("voiceListen")}</span>`;
  }
}

// ─── Copy ─────────────────────────────────────────────────────────────────────
async function copyAnswer() {
  if (!fullAnswerText) return;
  const clean = fullAnswerText.replace(/##\w+##/g, "\n").replace(/\n{3,}/g, "\n\n");
  try {
    await navigator.clipboard.writeText(clean);
    const btn = document.getElementById("copy-btn-text");
    btn.textContent = t("copiedBtn");
    setTimeout(() => (btn.textContent = t("copyBtn")), 2000);
  } catch (e) { console.error("Copy failed", e); }
}

// ─── PDF ──────────────────────────────────────────────────────────────────────
function downloadPDF() {
  if (!fullAnswerText) return;
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const sections = parseAnswerSections(fullAnswerText);
  const sectionColors = {
    "secQuestion": [234, 240, 255],
    "secFormula":  [255, 248, 230],
    "secSteps":    [240, 255, 240],
    "secAnswer":   [240, 255, 248],
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(83, 74, 183);
  doc.text("SolvAI — AI Professor Answer", 15, 18);

  const question = document.getElementById("question-box").value.trim();
  let y = 26;
  if (question) {
    doc.setFontSize(11);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 100, 120);
    const qLines = doc.splitTextToSize(`Q: ${question}`, 180);
    doc.text(qLines, 15, y);
    y += qLines.length * 6 + 4;
  }

  sections.forEach((sec) => {
    if (y > 270) { doc.addPage(); y = 15; }
    // Section header bar
    const label = sec.label ? t(sec.label) : "";
    if (label) {
      doc.setFillColor(...(sectionColors[sec.label] || [245, 245, 255]));
      doc.roundedRect(12, y - 4, 186, 9, 2, 2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(50, 40, 140);
      doc.text(label, 15, y + 2);
      y += 10;
    }
    // Content
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 50);
    const lines = sec.content
      .split("\n")
      .map((l) => l.replace(/^\d+\.\s*/, "").replace(/^-\s*/, "").trim())
      .filter(Boolean);
    lines.forEach((line, i) => {
      const prefix = sec.label === "secSteps" ? `${i + 1}.  ` : "    ";
      const wrapped = doc.splitTextToSize(prefix + line, 175);
      if (y + wrapped.length * 5.5 > 282) { doc.addPage(); y = 15; }
      doc.text(wrapped, 16, y);
      y += wrapped.length * 5.5 + 2;
    });
    y += 4;
  });

  doc.save("SolvAI_Answer.pdf");
}

// ─── WhatsApp ─────────────────────────────────────────────────────────────────
function shareWhatsApp() {
  if (!fullAnswerText) return;
  const question = document.getElementById("question-box").value.trim();
  const clean = fullAnswerText
    .replace(/##QUESTION##/g, "\n❓ *What is Asked*\n")
    .replace(/##FORMULA##/g,  "\n📐 *Formula / Method*\n")
    .replace(/##STEPS##/g,    "\n🔢 *Solution Steps*\n")
    .replace(/##ANSWER##/g,   "\n✅ *Final Answer*\n");
  const shareText = `*SolvAI — AI Professor*\n${question ? `\n*Q: ${question}*\n` : ""}${clean.slice(0, 1200)}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, "_blank");
}

// ─── Chat ─────────────────────────────────────────────────────────────────────
async function sendChat() {
  const input = document.getElementById("chat-input");
  const msg = input.value.trim();
  if (!msg) return;
  input.value = "";

  const chatBox = document.getElementById("chat-messages");
  const userBubble = document.createElement("div");
  userBubble.className = "chat-bubble user";
  userBubble.textContent = msg;
  chatBox.appendChild(userBubble);

  const loadingBubble = document.createElement("div");
  loadingBubble.className = "chat-bubble ai";
  loadingBubble.innerHTML = '<div class="loading"><span></span><span></span><span></span></div>';
  chatBox.appendChild(loadingBubble);
  chatBox.scrollTop = chatBox.scrollHeight;

  try {
    const res = await fetch(`${API}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ history: chatHistory || [], message: msg, lang: currentLang, subject: currentSubject }),
    });
    const data = await res.json();
    const reply = data.reply || "...";
    chatHistory.push({ role: "user", content: msg });
    chatHistory.push({ role: "assistant", content: reply });
    renderChatReply(loadingBubble, reply);
  } catch (err) {
    loadingBubble.textContent = t("errorRetry");
  }
  chatBox.scrollTop = chatBox.scrollHeight;
}
function clearChat() {
  document.getElementById("chat-messages").innerHTML = "";
  chatHistory = [];
}
// ─── Init ─────────────────────────────────────────────────────────────────────
speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
applyLangUI();