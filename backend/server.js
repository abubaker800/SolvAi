const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const multer = require("multer");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const upload = multer({ storage: multer.memoryStorage() });

const MODELS = [
  "gemini-3.5-flash",        // Best frontier-level free model for coding & agents
  "gemini-3.1-flash-lite",   // Ultra-fast, highly cost-efficient workhorse
  "gemini-2.5-flash",        // Backwards-compatible 2.5 series workhorse
  "gemini-2.5-flash-lite"    // Low-latency fallback from the 2.5 series
];

async function generateWithFallback(parts, config = {}) {
  let lastErr;
  for (const modelName of MODELS) {
    try {
      console.log(`Trying model: ${modelName}`);
      const model = genAI.getGenerativeModel({ model: modelName, ...config });
      const result = await model.generateContent(parts);
      console.log(`Success with: ${modelName}`);
      return result;
    } catch (err) {
      const retriable = err.status === 503 || err.status === 429 || err.status === 500;
      if (retriable) {
        console.log(`${modelName} unavailable (${err.status}), trying next...`);
        lastErr = err;
        continue;
      }
      throw err;
    }
  }
  throw new Error(`All models busy. Last error: ${lastErr?.message}`);
}

async function chatWithFallback(history, message, systemInstruction) {
  let lastErr;
  for (const modelName of MODELS) {
    try {
      console.log(`Chat trying: ${modelName}`);
      const model = genAI.getGenerativeModel({ model: modelName, systemInstruction });
      const chat = model.startChat({
        history: history.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
      });
      const result = await chat.sendMessage(message);
      console.log(`Chat success: ${modelName}`);
      return result;
    } catch (err) {
      const retriable = err.status === 503 || err.status === 429 || err.status === 500;
      if (retriable) {
        console.log(`${modelName} unavailable (${err.status}), trying next...`);
        lastErr = err;
        continue;
      }
      throw err;
    }
  }
  throw new Error(`All models busy. Last error: ${lastErr?.message}`);
}

function getLangPrompt(lang) {
  if (lang === "roman-urdu")
    return "Respond ONLY in Roman Urdu (Urdu written in Latin script). Example: 'Pehle hum formula lagate hain...'";
  if (lang === "roman-hindi")
    return "Respond ONLY in Roman Hindi (Hindi written in Latin script). Example: 'Pehle hum formula lagate hain...'";
  return "Respond in clear English.";
}

function extractVideoId(url) {
  const patterns = [
    /(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

async function getYouTubeTranscript(url) {
  try {
    const { YoutubeTranscript } = require("youtube-transcript");
    const videoId = extractVideoId(url);
    if (!videoId) return null;
    const items = await YoutubeTranscript.fetchTranscript(videoId);
    if (!items || items.length === 0) return null;
    return items.map((i) => i.text).join(" ").slice(0, 8000);
  } catch (e) {
    console.error("Transcript fetch failed:", e.message);
    return null;
  }
}
// ── Transcript availability check ──────────────────────────────────
app.post("/api/check-transcript", async (req, res) => {
  try {
    const { ytLink } = req.body;
    const transcript = await getYouTubeTranscript(ytLink);
    res.json({ available: !!transcript });
  } catch (e) {
    res.json({ available: false });
  }
});
// ─── /api/solve ───────────────────────────────────────────────────────────────
app.post("/api/solve", upload.single("image"), async (req, res) => {
  try {
    const { question, ytLink, lang, subject } = req.body;
    const langPrompt = getLangPrompt(lang);
    const subjectPrompts = {
  math: `You are an expert Mathematics professor. Use precise mathematical language. Always show formula derivation, algebraic steps, and verify the answer by substituting back. If the question involves geometry, describe diagrams clearly in words.`,
  physics: `You are an expert Physics professor. Always start by identifying the physical concept (Newton's law, energy conservation, etc). State the formula with units, substitute values with units at every step, and always write the final answer with correct SI units.`,
  chemistry: `You are an expert Chemistry professor. Identify whether the question is physical, organic, or inorganic chemistry. Balance equations if needed, explain the reaction mechanism or concept, and state observations where relevant.`,
  biology: `You are an expert Biology professor. Explain using proper biological terminology. Relate concepts to real body systems or nature where possible. For diagram-based questions, describe the structure clearly in words.`,
};

const subjectNote = subject && subject !== "general" && subjectPrompts[subject]
  ? subjectPrompts[subject]
  : "You are an expert academic professor. Answer clearly and thoroughly.";

    // ── Structured output prompt ──────────────────────────────────────────────
    // AI is told to use EXACTLY these 4 section markers so the frontend can
    // parse and render them as nice headed sections.
    const systemInstruction = `You are SolvAI. ${subjectNote} ${langPrompt}

IMPORTANT: Structure your answer using EXACTLY these 4 section headers on their own line:
##QUESTION##
##FORMULA##
##STEPS##
##ANSWER##

Under ##QUESTION## — explain what the question is asking in simple words.
Under ##FORMULA## — state the formula, rule, or method to be used.
Under ##STEPS## — write each calculation or reasoning step on its own line, starting with a number and dot (1. 2. 3. etc).
Under ##ANSWER## — state the final answer clearly and concisely.

Do NOT use markdown bold (**) or headers (#).
Do NOT use LaTeX notation like \sqrt{} or \frac{} or ^{}.
Instead use plain readable symbols:
- Square root → write as √x or √(a²)  
- Superscript/powers → use ² ³ ⁴ or write "squared", "cubed" (e.g. a² not a^2)
- Fractions → write as (a/b) or "a divided by b"
- Multiplication → use × not *
- Pi → use π
- Infinity → use ∞
- Greater/less than or equal → use ≥ ≤
- Therefore → use ∴
- Approximately → use ≈ 
Only use the four ##SECTION## markers above.`;

    let parts = [];
    if (req.file) {
      parts.push({
        inlineData: { mimeType: req.file.mimetype, data: req.file.buffer.toString("base64") },
      });
    }

    let contextNote = "";
    if (ytLink && ytLink.trim()) {
      const transcript = await getYouTubeTranscript(ytLink.trim());
      contextNote = transcript
        ? `Video transcript:\n\n"${transcript}"\n\nBased on this, `
        : `YouTube link: ${ytLink}. Answer based on the question. `;
    }

    parts.push({
      text: `${systemInstruction}\n\n${contextNote}Question: ${question || "Solve the question in the image."}`,
    });

    const result = await generateWithFallback(parts);
    const text = result.response.text();
    res.json({ answer: text });
  } catch (err) {
    console.error("Solve error:", err.message);
    res.status(503).json({ error: "Abhi AI thoda busy hai. 30 seconds baad dobara try karein." });
  }
});

// ─── /api/chat ────────────────────────────────────────────────────────────────
app.post("/api/chat", async (req, res) => {
  try {
    const { history, message, lang , subject } = req.body;
    const langPrompt = getLangPrompt(lang);
    const subjectPrompts = {
  math: `You are an expert Mathematics professor.`,
  physics: `You are an expert Physics professor. Always include units.`,
  chemistry: `You are an expert Chemistry professor.`,
  biology: `You are an expert Biology professor.`,
};
const subjectRole = subjectPrompts[subject] || "You are an expert academic professor.";
const systemInstruction = `You are SolvAI. ${subjectRole} ${langPrompt} Answer the student's followup question clearly. Structure longer answers with ##QUESTION## ##FORMULA## ##STEPS## ##ANSWER## markers if needed. Do NOT use markdown bold (**) or headers (#).
Do NOT use LaTeX notation like \sqrt{} or \frac{} or ^{}.
Instead use plain readable symbols:
- Square root → write as √x or √(a²)  
- Superscript/powers → use ² ³ ⁴ or write "squared", "cubed" (e.g. a² not a^2)
- Fractions → write as (a/b) or "a divided by b"
- Multiplication → use × not *
- Pi → use π
- Infinity → use ∞
- Greater/less than or equal → use ≥ ≤
- Therefore → use ∴
- Approximately → use ≈`;

    const result = await chatWithFallback(history || [], message, systemInstruction);
    const text = result.response.text();
    res.json({ reply: text });
  } catch (err) {
    console.error("Chat error:", err.message);
    res.status(503).json({ error: "Abhi AI thoda busy hai. 30 seconds baad dobara try karein." });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend is running at port : http://localhost:${PORT}`));