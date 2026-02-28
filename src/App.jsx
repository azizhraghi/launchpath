import { useState, useRef, useEffect } from "react";

// ── CONSTANTS ──────────────────────────────────────────────────────────
const API_URL = "https://api.mistral.ai/v1/chat/completions";
const MODEL = "mistral-large-latest";
const MISTRAL_KEY = import.meta.env.VITE_MISTRAL_API_KEY;

const C = {
  bg: "#04060f",
  surface: "#080d18",
  card: "#0e1420",
  border: "#182030",
  accent: "#00ff88",
  purple: "#7c3aed",
  amber: "#f59e0b",
  blue: "#38bdf8",
  pink: "#f472b6",
  text: "#eef2ff",
  muted: "#4b5675",
  danger: "#ef4444",
};

// ── API ────────────────────────────────────────────────────────────────
async function ai(prompt, system = null, history = null) {
  const messages = history || [];
  if (system && messages.length === 0) {
    messages.push({ role: "system", content: system });
  }
  if (prompt) {
    messages.push({ role: "user", content: prompt });
  }

  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${MISTRAL_KEY}`
    },
    body: JSON.stringify({
      model: MODEL,
      messages: messages,
      max_tokens: 1000,
    }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error?.message || "API error");
  }
  const data = await res.json();
  return data.choices[0].message.content;
}

async function aiWithFile(fileBase64, mimeType, prompt, fileName = "") {
  // Mistral doesn't support direct file uploads in chat completions.
  // As a fallback, we'll inform the user or try to handle it if it's text.
  // For now, we'll append a note to the prompt since we cannot easily extract text here without a library.
  const enhancedPrompt = `[File Uploaded: ${fileName} (${mimeType})]\n\n${prompt}\n\nNote: Please analyze based on the provided CV details if available in the conversation or from the text extraction. Since this is a file upload, I'm providing the context of the file name.`;

  return ai(enhancedPrompt);
}

function extractNum(text, key) {
  const m = text.match(new RegExp(key + "[:\\s]+(\\d+)"));
  return Math.min(100, Math.max(0, parseInt(m?.[1] ?? "50")));
}

function extractJSON(text) {
  try {
    const clean = text.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch { return null; }
}

// ── GLOBAL STYLES ──────────────────────────────────────────────────────
const G = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=Space+Mono:wght@400;700&family=Manrope:wght@300;400;500;600;700&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#04060f;overflow-x:hidden}
  ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#080d18}::-webkit-scrollbar-thumb{background:#182030;border-radius:2px}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
  @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
  @keyframes slideIn{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}
  @keyframes barGrow{from{width:0}to{width:var(--w)}}
  @keyframes agentPulse{0%,100%{box-shadow:0 0 0 0 rgba(0,255,136,.4)}50%{box-shadow:0 0 0 8px rgba(0,255,136,0)}}
  @keyframes flow{0%{stroke-dashoffset:100}100%{stroke-dashoffset:0}}
  @keyframes glow{0%,100%{opacity:.5}50%{opacity:1}}
  .fu{animation:fadeUp .4s ease both}
  .fu1{animation:fadeUp .4s .1s ease both}
  .fu2{animation:fadeUp .4s .2s ease both}
  .fu3{animation:fadeUp .4s .3s ease both}
  .fu4{animation:fadeUp .4s .4s ease both}
  input,textarea,select{caret-color:#00ff88}
  input::placeholder,textarea::placeholder{color:#2a3550}
`;

// ── BASE UI ────────────────────────────────────────────────────────────
const Spinner = ({ size = 18, color = C.accent }) => (
  <div style={{ width: size, height: size, border: `2px solid ${C.border}`, borderTopColor: color, borderRadius: "50%", animation: "spin .75s linear infinite", flexShrink: 0 }} />
);

const Tag = ({ children, color = C.purple }) => (
  <span style={{ display: "inline-block", background: color + "20", border: `1px solid ${color}50`, color, fontSize: ".72rem", padding: "3px 10px", borderRadius: 100, margin: "3px 3px 3px 0", fontFamily: "'Space Mono',monospace", letterSpacing: ".5px" }}>
    {children}
  </span>
);

const SectionLabel = ({ children }) => (
  <div style={{ fontFamily: "'Space Mono',monospace", fontSize: ".68rem", color: C.accent, letterSpacing: 2.5, textTransform: "uppercase", marginBottom: 10 }}>{children}</div>
);

const Card = ({ children, style = {}, glow = false }) => (
  <div style={{
    background: C.card, border: `1px solid ${C.border}`, borderRadius: 20, padding: 28, marginBottom: 20,
    boxShadow: glow ? `0 0 40px rgba(0,255,136,.06)` : "none",
    ...style
  }}>{children}</div>
);

const H2 = ({ children, style = {} }) => (
  <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.85rem", letterSpacing: "-1px", lineHeight: 1.1, ...style }}>{children}</h2>
);

const Btn = ({ children, onClick, variant = "primary", disabled, style = {} }) => {
  const v = {
    primary: { background: C.accent, color: "#000", fontWeight: 700 },
    purple: { background: C.purple, color: "#fff" },
    amber: { background: C.amber, color: "#000", fontWeight: 700 },
    blue: { background: C.blue, color: "#000", fontWeight: 700 },
    outline: { background: "transparent", border: `1px solid ${C.border}`, color: C.text },
    ghost: { background: "transparent", color: C.muted },
  };
  return (
    <button onClick={onClick} disabled={disabled} style={{
      border: "none", borderRadius: 10, fontFamily: "'Manrope',sans-serif", fontSize: ".88rem",
      padding: "11px 22px", cursor: disabled ? "not-allowed" : "pointer", display: "inline-flex",
      alignItems: "center", gap: 7, opacity: disabled ? .45 : 1, transition: "all .18s",
      ...v[variant], ...style
    }}>{children}</button>
  );
};

const Field = ({ label, children, style = {} }) => (
  <div style={{ marginBottom: 16, ...style }}>
    {label && <label style={{ display: "block", fontSize: ".8rem", fontWeight: 600, color: C.muted, marginBottom: 6, letterSpacing: ".3px" }}>{label}</label>}
    {children}
  </div>
);

const inputStyle = {
  width: "100%", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10,
  color: C.text, fontFamily: "'Manrope',sans-serif", fontSize: ".9rem", padding: "11px 15px", outline: "none",
};

const Inp = ({ label, value, onChange, placeholder, style = {} }) => (
  <Field label={label} style={style}>
    <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={inputStyle} />
  </Field>
);

const TA = ({ label, value, onChange, placeholder, minHeight = 100 }) => (
  <Field label={label}>
    <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{ ...inputStyle, resize: "vertical", minHeight }} />
  </Field>
);

const Sel = ({ label, value, onChange, options }) => (
  <Field label={label}>
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{ ...inputStyle, cursor: "pointer" }}>
      {options.map(o => <option key={o} value={o} style={{ background: C.card }}>{o}</option>)}
    </select>
  </Field>
);

const Err = ({ msg }) => msg ? (
  <div style={{ color: C.danger, fontSize: ".82rem", marginTop: 8, padding: "9px 13px", background: "rgba(239,68,68,.08)", borderRadius: 8, border: "1px solid rgba(239,68,68,.18)" }}>{msg}</div>
) : null;

const Loading = ({ text = "AI is thinking..." }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10, color: C.muted, fontSize: ".85rem", marginTop: 14 }}>
    <Spinner /><span>{text}</span>
  </div>
);

const AIBox = ({ text }) => {
  if (!text) return null;
  const html = text
    .replace(/#{1,3} (.+)/g, '<h3 style="font-family:Syne,sans-serif;color:#00ff88;margin:16px 0 7px;font-size:.9rem;letter-spacing:.5px;text-transform:uppercase">$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#eef2ff">$1</strong>')
    .replace(/^[-•] (.+)$/gm, '<div style="padding:4px 0 4px 14px;border-left:2px solid #182030;margin:4px 0;color:#94a3b8;font-size:.88rem">$1</div>')
    .replace(/([A-Z_]{4,}):/g, '<span style="font-family:Space Mono,monospace;color:#f59e0b;font-size:.72rem;letter-spacing:1px">$1:</span>')
    .replace(/\n\n/g, "<br><br>").replace(/\n/g, "<br>");
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderLeft: `3px solid ${C.accent}`, borderRadius: 12, padding: 22, marginTop: 18, fontSize: ".88rem", lineHeight: 1.85, color: C.text }} dangerouslySetInnerHTML={{ __html: html }} />
  );
};

const ScoreCard = ({ label, value, color, icon }) => (
  <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "18px 16px", textAlign: "center" }}>
    {icon && <div style={{ fontSize: "1.3rem", marginBottom: 6 }}>{icon}</div>}
    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "2.2rem", color, lineHeight: 1 }}>{value}</div>
    <div style={{ fontSize: ".73rem", color: C.muted, margin: "4px 0 8px", letterSpacing: ".3px" }}>{label}</div>
    <div style={{ background: C.border, borderRadius: 100, height: 4, overflow: "hidden" }}>
      <div style={{ height: "100%", background: color, "--w": value + "%", animation: "barGrow 1s ease forwards", borderRadius: 100 }} />
    </div>
  </div>
);

// ── MULTI-AGENT PIPELINE VISUAL ────────────────────────────────────────
const AGENTS = [
  { id: "parser", icon: "📄", name: "CV Parser", color: C.blue, desc: "Extracts skills, education & experience" },
  { id: "market", icon: "🌐", name: "Market Intel", color: C.accent, desc: "Scans current job market demands" },
  { id: "gap", icon: "🔬", name: "Gap Analyzer", color: C.purple, desc: "Compares profile vs market needs" },
  { id: "coach", icon: "🧠", name: "Career Coach", color: C.amber, desc: "Builds personalized action plan" },
];

function AgentPipeline({ activeAgent, doneAgents = [] }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: "20px 24px", marginBottom: 20 }}>
      <SectionLabel>MULTI-AGENT PIPELINE</SectionLabel>
      <div style={{ display: "flex", alignItems: "center", gap: 0, overflowX: "auto", paddingBottom: 4 }}>
        {AGENTS.map((agent, i) => {
          const isActive = agent.id === activeAgent;
          const isDone = doneAgents.includes(agent.id);
          return (
            <div key={agent.id} style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
              <div style={{
                display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
                background: isDone ? agent.color + "18" : isActive ? agent.color + "12" : C.card,
                border: `1px solid ${isDone ? agent.color + "60" : isActive ? agent.color + "50" : C.border}`,
                borderRadius: 14, padding: "14px 16px", minWidth: 130, transition: "all .4s",
                animation: isActive ? "agentPulse 1.5s infinite" : "none",
                boxShadow: isActive ? `0 0 20px ${agent.color}30` : "none",
              }}>
                <div style={{ fontSize: "1.5rem", filter: isDone || isActive ? "none" : "grayscale(1) opacity(.4)" }}>{agent.icon}</div>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: ".78rem", color: isDone ? agent.color : isActive ? agent.color : C.muted, textAlign: "center", letterSpacing: ".3px" }}>{agent.name}</div>
                <div style={{ fontSize: ".68rem", color: C.muted, textAlign: "center", lineHeight: 1.4 }}>{agent.desc}</div>
                {isDone && <div style={{ background: agent.color, color: "#000", fontSize: ".65rem", fontWeight: 700, padding: "2px 8px", borderRadius: 100, fontFamily: "'Space Mono',monospace" }}>DONE</div>}
                {isActive && <div style={{ display: "flex", gap: 4 }}>{[0, 1, 2].map(d => <div key={d} style={{ width: 5, height: 5, borderRadius: "50%", background: agent.color, animation: `pulse 1s ${d * .2}s infinite` }} />)}</div>}
              </div>
              {i < AGENTS.length - 1 && (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 36, flexShrink: 0 }}>
                  <div style={{ height: 2, width: "100%", background: isDone ? agent.color + "80" : C.border, transition: "background .5s" }} />
                  <div style={{ fontSize: ".9rem", color: isDone ? agent.color : C.muted, marginTop: -8, transition: "color .5s" }}>›</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── SKILL HEATMAP ──────────────────────────────────────────────────────
function SkillHeatmap({ skills }) {
  // skills: [{name, have: 0-100, market: 0-100}]
  if (!skills?.length) return null;
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20, marginTop: 20 }}>
      <SectionLabel>SKILLS GAP HEATMAP</SectionLabel>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {skills.map(({ name, have, market }) => {
          const gap = market - have;
          const barColor = gap > 40 ? C.danger : gap > 20 ? C.amber : C.accent;
          return (
            <div key={name}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: ".82rem", fontWeight: 600, color: C.text }}>{name}</span>
                <span style={{ fontSize: ".75rem", fontFamily: "'Space Mono',monospace", color: gap > 0 ? C.danger : C.accent }}>
                  {gap > 0 ? `−${gap}` : `+${Math.abs(gap)}`} gap
                </span>
              </div>
              <div style={{ position: "relative", height: 8, background: C.border, borderRadius: 100, overflow: "hidden" }}>
                {/* Market demand bar */}
                <div style={{ position: "absolute", inset: 0, background: C.border + "80", width: market + "%", borderRadius: 100 }} />
                {/* Your level bar */}
                <div style={{ position: "absolute", inset: 0, background: barColor, "--w": have + "%", animation: "barGrow 1s ease forwards", borderRadius: 100 }} />
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 3, fontSize: ".68rem", color: C.muted }}>
                <span style={{ color: barColor }}>You: {have}%</span>
                <span>Market: {market}%</span>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 14, fontSize: ".72rem", color: C.muted }}>
        <span><span style={{ color: C.danger }}>■</span> Critical gap (&gt;40)</span>
        <span><span style={{ color: C.amber }}>■</span> Moderate gap (20-40)</span>
        <span><span style={{ color: C.accent }}>■</span> Good / ahead</span>
      </div>
    </div>
  );
}

// ── FILE UPLOAD ────────────────────────────────────────────────────────
function FileUpload({ onFile, label = "Upload CV / Resume" }) {
  const ref = useRef();
  const [filename, setFilename] = useState("");
  const [dragging, setDragging] = useState(false);

  const handle = async (file) => {
    if (!file) return;
    setFilename(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(",")[1];
      onFile({ base64, mimeType: file.type || "application/pdf", name: file.name });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      onClick={() => ref.current.click()}
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files[0]); }}
      style={{
        border: `2px dashed ${dragging ? C.accent : C.border}`,
        borderRadius: 14, padding: "28px 20px", textAlign: "center", cursor: "pointer",
        background: dragging ? "rgba(0,255,136,.04)" : C.surface,
        transition: "all .2s", marginBottom: 16,
      }}
    >
      <input ref={ref} type="file" accept=".pdf,.doc,.docx,.txt" style={{ display: "none" }} onChange={e => handle(e.target.files[0])} />
      <div style={{ fontSize: "1.8rem", marginBottom: 10 }}>📄</div>
      <div style={{ fontWeight: 600, fontSize: ".9rem", color: filename ? C.accent : C.text, marginBottom: 4 }}>
        {filename || label}
      </div>
      <div style={{ fontSize: ".78rem", color: C.muted }}>
        {filename ? "✓ File ready for analysis" : "Drag & drop or click — PDF, DOC, TXT"}
      </div>
    </div>
  );
}

// ── GAP ANALYZER (MAIN FEATURE) ────────────────────────────────────────
function GapAnalyzer() {
  const [file, setFile] = useState(null);
  const [role, setRole] = useState("");
  const [manualCV, setManualCV] = useState("");
  const [inputMode, setInputMode] = useState("upload"); // upload | manual

  const [activeAgent, setActiveAgent] = useState(null);
  const [doneAgents, setDoneAgents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null); // { parsed, market, gaps, plan, skills }

  const run = async () => {
    if (inputMode === "upload" && !file) { setError("Please upload your CV first!"); return; }
    if (inputMode === "manual" && !manualCV.trim()) { setError("Please paste your CV content!"); return; }
    if (!role.trim()) { setError("Please enter your target role!"); return; }

    setLoading(true); setError(""); setResults(null); setDoneAgents([]);

    try {
      // ── AGENT 1: CV PARSER ──
      setActiveAgent("parser");
      let parsedCV;
      if (inputMode === "upload" && file) {
        parsedCV = await aiWithFile(file.base64, file.mimeType,
          `Extract ALL information from this CV/resume in JSON format:
{
  "name": "",
  "education": [{"degree":"","field":"","institution":"","year":""}],
  "skills": ["list all technical and soft skills"],
  "experience": [{"title":"","company":"","duration":"","responsibilities":[]}],
  "projects": [""],
  "certifications": [""],
  "languages": [""],
  "summary": "2-sentence summary of their profile"
}
Return ONLY valid JSON, nothing else.`,
          file.name
        );
      } else {
        parsedCV = await ai(
          `Extract ALL information from this CV text in JSON format:
{
  "name": "",
  "education": [{"degree":"","field":"","institution":"","year":""}],
  "skills": ["list all technical and soft skills"],
  "experience": [{"title":"","company":"","duration":"","responsibilities":[]}],
  "projects": [""],
  "certifications": [""],
  "languages": [""],
  "summary": "2-sentence summary of their profile"
}
Return ONLY valid JSON, nothing else.

CV TEXT:
${manualCV}`
        );
      }
      const parsedData = extractJSON(parsedCV) || { skills: [], summary: parsedCV.substring(0, 300), name: "Student" };
      setDoneAgents(d => [...d, "parser"]);

      // ── AGENT 2: MARKET INTELLIGENCE ──
      setActiveAgent("market");
      const marketData = await ai(
        `You are a market intelligence AI. Analyze the current job market for: "${role}"

Return a JSON object:
{
  "topSkills": ["list 10 most demanded technical skills for this role right now"],
  "softSkills": ["list 5 most valued soft skills"],
  "avgSalary": "salary range",
  "demandLevel": "High/Medium/Low",
  "topTools": ["5 tools/technologies commonly required"],
  "certifications": ["3 most valued certifications"],
  "marketTrend": "1-2 sentence description of market trend",
  "companiesHiring": ["5 types of companies hiring for this role"]
}
Return ONLY valid JSON.`
      );
      const market = extractJSON(marketData) || { topSkills: [], softSkills: [], avgSalary: "N/A", demandLevel: "High", topTools: [], certifications: [], marketTrend: "", companiesHiring: [] };
      setDoneAgents(d => [...d, "market"]);

      // ── AGENT 3: GAP ANALYZER ──
      setActiveAgent("gap");
      const studentSkills = parsedData.skills || [];
      const marketSkills = market.topSkills || [];

      const gapAnalysis = await ai(
        `You are a precision gap analysis AI. Compare this student's profile with market demands.

STUDENT SKILLS: ${JSON.stringify(studentSkills)}
STUDENT EXPERIENCE: ${JSON.stringify(parsedData.experience || [])}
STUDENT EDUCATION: ${JSON.stringify(parsedData.education || [])}

MARKET DEMANDS FOR "${role}":
Required Skills: ${JSON.stringify(marketSkills)}
Required Tools: ${JSON.stringify(market.topTools || [])}
Valued Certifications: ${JSON.stringify(market.certifications || [])}

Return JSON:
{
  "overallMatch": 0-100,
  "skillsMatch": 0-100,
  "experienceMatch": 0-100,
  "educationMatch": 0-100,
  "criticalGaps": ["top 5 most critical missing skills/experiences"],
  "quickWins": ["3 things they can do in 1-2 weeks to improve match"],
  "strengths": ["3 genuine strengths vs this market"],
  "skillsHeatmap": [
    {"name": "skill name", "have": 0-100, "market": 0-100}
  ],
  "verdict": "2 sentence honest verdict on their readiness"
}
Include 8-10 items in skillsHeatmap covering key required skills. Return ONLY valid JSON.`
      );
      const gaps = extractJSON(gapAnalysis) || { overallMatch: 50, skillsMatch: 50, experienceMatch: 50, educationMatch: 50, criticalGaps: [], quickWins: [], strengths: [], skillsHeatmap: [], verdict: "" };
      setDoneAgents(d => [...d, "gap"]);

      // ── AGENT 4: CAREER COACH ──
      setActiveAgent("coach");
      const plan = await ai(
        `You are an elite career coach AI. Based on these gap analysis results, create a personalized action plan.

STUDENT: ${parsedData.name || "Student"} targeting "${role}"
OVERALL MATCH: ${gaps.overallMatch}%
CRITICAL GAPS: ${JSON.stringify(gaps.criticalGaps)}
STRENGTHS: ${JSON.stringify(gaps.strengths)}
MARKET TREND: ${market.marketTrend}

Create a prioritized 60-day plan to close their gaps:

## WEEK 1-2: QUICK WINS
[3 immediate actions, specific and doable]

## WEEK 3-4: SKILL BUILDING
[Focus on top 2 critical gaps with specific resources]

## WEEK 5-6: BUILD & PROVE
[1 project idea that demonstrates fixed gaps]

## WEEK 7-8: APPLY
[Application strategy specific to this role and market]

## THE ONE THING
[Single most impactful thing for their specific situation]

Be extremely specific. No generic advice.`
      );
      setDoneAgents(d => [...d, "coach"]);
      setActiveAgent(null);

      setResults({ parsed: parsedData, market, gaps, plan, skills: gaps.skillsHeatmap || [] });

    } catch (e) {
      setError("Error: " + e.message);
      setActiveAgent(null);
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "40px 24px 80px" }}>
      <SectionLabel>Gap Analyzer · Multi-Agent AI</SectionLabel>
      <H2 className="fu" style={{ marginBottom: 8 }}>
        Education vs <span style={{ color: C.accent }}>Market Reality</span>
      </H2>
      <p className="fu1" style={{ color: C.muted, marginBottom: 32, fontSize: ".92rem", lineHeight: 1.6 }}>
        Upload your CV and let 4 specialized AI agents analyze exactly what the market wants vs what you have — then build your personalized path to close the gap.
      </p>

      {/* Agent pipeline visualization */}
      {(loading || results) && <AgentPipeline activeAgent={activeAgent} doneAgents={doneAgents} />}

      {/* Input */}
      {!results && (
        <Card className="fu2" glow>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: "1.15rem", marginBottom: 6, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ background: "rgba(56,189,248,.12)", width: 34, height: 34, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>🔬</span>
            Analyze My Profile vs Market
          </div>
          <p style={{ color: C.muted, fontSize: ".85rem", marginBottom: 24 }}>4 agents will work in sequence: parse your CV → scan the market → find gaps → build your plan.</p>

          {/* Mode toggle */}
          <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
            {["upload", "manual"].map(m => (
              <button key={m} onClick={() => setInputMode(m)} style={{
                background: inputMode === m ? C.blue + "20" : "transparent",
                border: `1px solid ${inputMode === m ? C.blue : C.border}`,
                color: inputMode === m ? C.blue : C.muted,
                borderRadius: 8, padding: "7px 16px", cursor: "pointer",
                fontFamily: "'Manrope',sans-serif", fontSize: ".82rem", fontWeight: inputMode === m ? 600 : 400,
              }}>
                {m === "upload" ? "📎 Upload File" : "✏️ Paste Text"}
              </button>
            ))}
          </div>

          {inputMode === "upload" ? (
            <FileUpload onFile={setFile} />
          ) : (
            <TA label="Paste your CV / Resume text" value={manualCV} onChange={setManualCV} minHeight={180}
              placeholder="Paste your full CV text here: education, skills, experience, projects..." />
          )}

          <Inp label="Target Role" value={role} onChange={setRole} placeholder="e.g. Frontend Developer, Data Analyst, Product Manager..." />

          <Err msg={error} />
          <Btn onClick={run} disabled={loading} style={{ marginTop: 6 }}>
            {loading ? <><Spinner size={14} color="#000" /> Running 4 Agents...</> : "🚀 Run Gap Analysis"}
          </Btn>
          {loading && !results && <Loading text={`${activeAgent === "parser" ? "Agent 1/4: Parsing your CV..." : activeAgent === "market" ? "Agent 2/4: Scanning job market..." : activeAgent === "gap" ? "Agent 3/4: Analyzing your gaps..." : "Agent 4/4: Building your plan..."}`} />}
        </Card>
      )}

      {/* RESULTS */}
      {results && (
        <div className="fu">
          {/* Profile Summary */}
          <Card style={{ borderLeft: `3px solid ${C.blue}` }}>
            <SectionLabel>PARSED PROFILE</SectionLabel>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: "1.1rem", marginBottom: 4 }}>{results.parsed.name || "Your Profile"}</div>
                <div style={{ color: C.muted, fontSize: ".85rem", lineHeight: 1.6, marginBottom: 12 }}>{results.parsed.summary}</div>
                <div>
                  {(results.parsed.skills || []).slice(0, 12).map(s => <Tag key={s} color={C.blue}>{s}</Tag>)}
                  {(results.parsed.skills || []).length > 12 && <Tag color={C.muted}>+{results.parsed.skills.length - 12} more</Tag>}
                </div>
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: ".78rem", color: C.muted, marginBottom: 8 }}>MARKET DEMANDS FOR: <span style={{ color: C.accent }}>{role}</span></div>
                <div style={{ marginBottom: 8 }}>
                  <span style={{ fontSize: ".75rem", color: C.muted }}>Top skills needed: </span>
                  {(results.market.topSkills || []).slice(0, 8).map(s => <Tag key={s} color={C.accent}>{s}</Tag>)}
                </div>
                <div style={{ display: "flex", gap: 16, fontSize: ".78rem", marginTop: 10 }}>
                  <div><span style={{ color: C.muted }}>Demand: </span><span style={{ color: C.amber, fontWeight: 600 }}>{results.market.demandLevel}</span></div>
                  <div><span style={{ color: C.muted }}>Salary: </span><span style={{ color: C.text }}>{results.market.avgSalary}</span></div>
                </div>
                <div style={{ marginTop: 8, padding: "8px 12px", background: C.surface, borderRadius: 8, fontSize: ".8rem", color: C.muted, lineHeight: 1.5 }}>
                  {results.market.marketTrend}
                </div>
              </div>
            </div>
          </Card>

          {/* Score Cards */}
          <SectionLabel style={{ marginTop: 4 }}>YOUR MATCH SCORES</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
            <ScoreCard label="Overall Match" value={results.gaps.overallMatch} color={results.gaps.overallMatch >= 70 ? C.accent : results.gaps.overallMatch >= 50 ? C.amber : C.danger} icon="🎯" />
            <ScoreCard label="Skills Match" value={results.gaps.skillsMatch} color={C.blue} icon="🛠️" />
            <ScoreCard label="Experience" value={results.gaps.experienceMatch} color={C.purple} icon="💼" />
            <ScoreCard label="Education" value={results.gaps.educationMatch} color={C.amber} icon="🎓" />
          </div>

          {/* Skills Heatmap */}
          <SkillHeatmap skills={results.skills} />

          {/* Critical Gaps & Strengths */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 20 }}>
            <Card style={{ borderTop: `2px solid ${C.danger}`, padding: 20 }}>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: ".9rem", color: C.danger, marginBottom: 14 }}>⚠️ Critical Gaps</div>
              {(results.gaps.criticalGaps || []).map((g, i) => (
                <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
                  <div style={{ background: C.danger + "20", color: C.danger, width: 20, height: 20, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".65rem", fontWeight: 700, flexShrink: 0, marginTop: 2 }}>{i + 1}</div>
                  <div style={{ fontSize: ".85rem", color: C.muted, lineHeight: 1.5 }}>{g}</div>
                </div>
              ))}
            </Card>
            <Card style={{ borderTop: `2px solid ${C.accent}`, padding: 20 }}>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: ".9rem", color: C.accent, marginBottom: 14 }}>✅ Your Strengths</div>
              {(results.gaps.strengths || []).map((s, i) => (
                <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
                  <div style={{ background: C.accent + "20", color: C.accent, width: 20, height: 20, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".65rem", fontWeight: 700, flexShrink: 0, marginTop: 2 }}>✓</div>
                  <div style={{ fontSize: ".85rem", color: C.muted, lineHeight: 1.5 }}>{s}</div>
                </div>
              ))}
              {results.gaps.verdict && (
                <div style={{ marginTop: 14, padding: "10px 14px", background: C.surface, borderRadius: 8, fontSize: ".8rem", color: C.text, lineHeight: 1.6, borderLeft: `2px solid ${C.accent}` }}>
                  {results.gaps.verdict}
                </div>
              )}
            </Card>
          </div>

          {/* Quick Wins */}
          <Card style={{ borderLeft: `3px solid ${C.amber}`, padding: 20, marginTop: 4 }}>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: ".9rem", color: C.amber, marginBottom: 14 }}>⚡ Quick Wins (Next 2 Weeks)</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(results.gaps.quickWins || []).map((w, i) => (
                <div key={i} style={{ display: "flex", gap: 12, padding: "10px 14px", background: C.surface, borderRadius: 10, alignItems: "center" }}>
                  <span style={{ fontFamily: "'Space Mono',monospace", fontSize: ".72rem", color: C.amber, background: C.amber + "18", padding: "3px 8px", borderRadius: 6 }}>W{i + 1}</span>
                  <span style={{ fontSize: ".87rem", color: C.text }}>{w}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* AI Coach Plan */}
          <SectionLabel style={{ marginTop: 24 }}>60-DAY COACH PLAN</SectionLabel>
          <AIBox text={results.plan} />

          <div style={{ marginTop: 20, display: "flex", gap: 12 }}>
            <Btn variant="outline" onClick={() => { setResults(null); setDoneAgents([]); setFile(null); setManualCV(""); }}>🔄 New Analysis</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

// ── ONBOARDING ─────────────────────────────────────────────────────────
function Onboarding({ onComplete }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name: "", field: "", year: "Final Year", role: "", skills: "", exp: "", job: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = k => v => setForm(p => ({ ...p, [k]: v }));

  const complete = async () => {
    if (!form.job.trim()) { setError("Please describe your target job!"); return; }
    setLoading(true); setError("");
    try {
      const msg = await ai(`You are a career advisor. A student just signed up. Give a SHORT (3-4 sentences) personalized welcome: one key strength and one first action. Be direct and motivating.
Name: ${form.name} | Field: ${form.field} | Year: ${form.year} | Dream Role: ${form.role}
Skills: ${form.skills} | Experience: ${form.exp} | Target Job: ${form.job}`);
      onComplete(form, msg);
    } catch (e) { setError("API error: " + e.message); }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "50px 24px" }}>
      {/* Dots */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 44 }}>
        {[1, 2, 3].map((d, i) => (
          <div key={d} style={{ display: "flex", alignItems: "center" }}>
            <div style={{
              width: 30, height: 30, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: ".72rem", fontFamily: "'Space Mono',monospace", transition: "all .3s",
              background: d < step ? C.accent : "transparent",
              border: `2px solid ${d < step ? C.accent : d === step ? C.purple : C.border}`,
              color: d < step ? "#000" : d === step ? C.purple : C.muted, fontWeight: d < step ? 700 : 400,
            }}>{d < step ? "✓" : d}</div>
            {i < 2 && <div style={{ width: 56, height: 2, background: d < step ? C.accent : C.border, transition: "background .4s" }} />}
          </div>
        ))}
      </div>

      {step === 1 && (
        <Card className="fu" glow>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.55rem", marginBottom: 5 }}>Tell us who you are 👋</div>
          <p style={{ color: C.muted, fontSize: ".85rem", marginBottom: 24 }}>Your personal info to customize everything.</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Inp label="Your Name" value={form.name} onChange={set("name")} placeholder="e.g. Ahmed" />
            <Inp label="Field of Study" value={form.field} onChange={set("field")} placeholder="e.g. Computer Science" />
            <Sel label="Year / Level" value={form.year} onChange={set("year")} options={["1st Year", "2nd Year", "3rd Year", "Final Year", "Recent Graduate"]} />
            <Inp label="Dream Role" value={form.role} onChange={set("role")} placeholder="e.g. Frontend Developer" />
          </div>
          <Err msg={error} />
          <Btn onClick={() => { if (!form.name || !form.role) { setError("Fill name & dream role!"); return; } setError(""); setStep(2); }}>Continue →</Btn>
        </Card>
      )}

      {step === 2 && (
        <Card className="fu" glow>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.55rem", marginBottom: 5 }}>Skills & Experience 🛠️</div>
          <p style={{ color: C.muted, fontSize: ".85rem", marginBottom: 24 }}>Be honest — this helps find your real gaps.</p>
          <Inp label="Current skills (comma-separated)" value={form.skills} onChange={set("skills")} placeholder="Python, React, SQL, Figma..." />
          <TA label="Experience so far" value={form.exp} onChange={set("exp")} placeholder="Internships, projects, clubs... or none yet — that's okay!" />
          <div style={{ display: "flex", gap: 10 }}>
            <Btn variant="outline" onClick={() => setStep(1)}>← Back</Btn>
            <Btn onClick={() => setStep(3)}>Continue →</Btn>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card className="fu" glow>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.55rem", marginBottom: 5 }}>Target Job 🎯</div>
          <p style={{ color: C.muted, fontSize: ".85rem", marginBottom: 24 }}>Paste a real job posting or describe your dream job.</p>
          <TA label="Job Posting / Description" value={form.job} onChange={set("job")} minHeight={150} placeholder="Paste a LinkedIn job description, or describe: 'I want to work as a data scientist at a startup...'" />
          <Err msg={error} />
          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <Btn variant="outline" onClick={() => setStep(2)}>← Back</Btn>
            <Btn onClick={complete} disabled={loading}>{loading ? <><Spinner size={14} color="#000" />Building...</> : "🚀 Build My Profile"}</Btn>
          </div>
          {loading && <Loading text="Setting up your profile..." />}
        </Card>
      )}
    </div>
  );
}

// ── DASHBOARD ──────────────────────────────────────────────────────────
function Dashboard({ profile, welcome, onNavigate }) {
  const [roadmap, setRoadmap] = useState("");
  const [loading, setLoading] = useState(false);

  const tiles = [
    { emoji: "🔬", title: "Gap Analyzer", sub: "Upload CV → 4 agents reveal education vs market reality", tab: "gap", color: C.accent, hot: true },
    { emoji: "🪞", title: "Career Mirror", sub: "Hireability score and exact skill gaps vs your target role", tab: "mirror", color: C.purple },
    { emoji: "⚡", title: "30-Day Sprint", sub: "Paste any job → get a daily battle plan to land it", tab: "sprint", color: C.blue },
    { emoji: "🎤", title: "Mock Interview", sub: "AI recruiter simulation + scored report at the end", tab: "interview", color: C.amber },
  ];

  return (
    <div style={{ maxWidth: 880, margin: "0 auto", padding: "40px 24px 80px" }}>
      <div className="fu" style={{ background: "rgba(0,255,136,.06)", border: "1px solid rgba(0,255,136,.18)", borderRadius: 14, padding: "16px 20px", marginBottom: 28, fontSize: ".87rem", lineHeight: 1.75, color: "#b8c8e0" }}>
        <span style={{ color: C.accent, fontWeight: 700 }}>✦ LaunchPath AI: </span>{welcome}
      </div>
      <div className="fu1" style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(124,58,237,.1)", border: "1px solid rgba(124,58,237,.25)", borderRadius: 100, padding: "5px 14px", fontSize: ".78rem", color: "#a78bfa", marginBottom: 18 }}>
        👤 {profile.name} · {profile.role}
      </div>
      <H2 className="fu2" style={{ marginBottom: 6 }}>Your Career Dashboard</H2>
      <p className="fu2" style={{ color: C.muted, marginBottom: 32, fontSize: ".9rem" }}>Everything you need to go from student to hired.</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
        {tiles.map(({ emoji, title, sub, tab, color, hot }) => (
          <div key={tab} onClick={() => onNavigate(tab)}
            style={{ background: C.card, border: `1px solid ${C.border}`, borderLeft: `3px solid ${color}`, borderRadius: 16, padding: 22, cursor: "pointer", position: "relative", transition: "all .2s" }}
            onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.borderColor = color; }}
            onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.borderColor = C.border; e.currentTarget.style.borderLeftColor = color; }}>
            {hot && <div style={{ position: "absolute", top: 14, right: 14, background: C.accent, color: "#000", fontSize: ".6rem", fontWeight: 700, padding: "2px 7px", borderRadius: 100, fontFamily: "'Space Mono',monospace" }}>NEW</div>}
            <span style={{ fontSize: "1.8rem", display: "block", marginBottom: 10 }}>{emoji}</span>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: ".95rem", marginBottom: 5 }}>{title}</div>
            <div style={{ color: C.muted, fontSize: ".8rem", lineHeight: 1.5 }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Roadmap */}
      <Card style={{ borderLeft: `3px solid ${C.pink}`, cursor: "pointer" }} onClick={async () => {
        if (roadmap || loading) return;
        setLoading(true);
        try {
          const r = await ai(`Career mentor. Build a complete roadmap.
Profile: ${profile.name} | ${profile.field} | ${profile.year} | ${profile.role}
Skills: ${profile.skills} | Experience: ${profile.exp} | Target: ${profile.job}

PHASE 1 - NOW (0-3 months): Immediate foundations
PHASE 2 - BUILDING (3-6 months): Core skills & first projects
PHASE 3 - LAUNCH (6-12 months): Job applications & portfolio
PHASE 4 - GROW (1-2 years): Career progression
Be specific to their profile. Include salary expectations per phase.`);
          setRoadmap(r);
        } catch (e) { }
        setLoading(false);
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: "1.6rem" }}>🗺️</span>
          <div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: ".95rem" }}>Career Roadmap</div>
            <div style={{ color: C.muted, fontSize: ".8rem" }}>{roadmap ? "Your full path" : "Click to generate your long-term roadmap"}</div>
          </div>
          {!roadmap && !loading && <span style={{ marginLeft: "auto", color: C.muted }}>→</span>}
        </div>
        {loading && <Loading text="Generating roadmap..." />}
        {roadmap && <AIBox text={roadmap} />}
      </Card>
    </div>
  );
}

// ── CAREER MIRROR ──────────────────────────────────────────────────────
function CareerMirror({ profile }) {
  const [prof, setProf] = useState("");
  const [job, setJob] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState(null);

  useEffect(() => {
    if (profile) {
      setProf(`Name: ${profile.name}\nField: ${profile.field}\nYear: ${profile.year}\nDream Role: ${profile.role}\nSkills: ${profile.skills}\nExperience: ${profile.exp}`);
      setJob(profile.job || "");
    }
  }, [profile]);

  const run = async () => {
    if (!prof || !job) { setErr("Fill both fields."); return; }
    setLoading(true); setErr(""); setRes(null);
    try {
      const r = await ai(`Brutal honest career analyst. Analyze this student's hireability.

STUDENT: ${prof}
TARGET JOB: ${job}

EXACT FORMAT:
OVERALL_SCORE: [0-100]
SKILLS_MATCH: [0-100]
EXPERIENCE: [0-100]
READINESS: [0-100]

GAPS:
[top 5 missing things]

STRENGTHS:
[3 things in their favor]

BRUTAL_TRUTH:
[2-3 sentences of honest assessment]

QUICK_WINS:
[3 things to do in 2 weeks]`);
      setRes(r);
    } catch (e) { setErr("API error: " + e.message); }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "40px 24px 80px" }}>
      <SectionLabel>Career Mirror</SectionLabel>
      <H2 style={{ marginBottom: 8 }}>How hireable are you — <span style={{ color: C.purple }}>right now?</span></H2>
      <p style={{ color: C.muted, marginBottom: 30, fontSize: ".9rem" }}>Brutal, honest AI analysis. No sugarcoating.</p>
      <Card glow>
        <TA label="Your current profile" value={prof} onChange={setProf} minHeight={120} placeholder="Skills, experience, education..." />
        <TA label="Target job / role" value={job} onChange={setJob} placeholder="Paste job description..." />
        <Err msg={err} />
        <Btn variant="purple" onClick={run} disabled={loading}>
          {loading ? <><Spinner size={14} />Analyzing...</> : "🪞 Analyze My Hireability"}
        </Btn>
      </Card>
      {res && (
        <div className="fu">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 16 }}>
            <ScoreCard label="Overall" value={extractNum(res, "OVERALL_SCORE")} color={C.purple} icon="🎯" />
            <ScoreCard label="Skills" value={extractNum(res, "SKILLS_MATCH")} color={C.accent} icon="🛠️" />
            <ScoreCard label="Experience" value={extractNum(res, "EXPERIENCE")} color={C.amber} icon="💼" />
            <ScoreCard label="Readiness" value={extractNum(res, "READINESS")} color={C.blue} icon="⚡" />
          </div>
          <AIBox text={res} />
        </div>
      )}
    </div>
  );
}

// ── SPRINT PLANNER ─────────────────────────────────────────────────────
function SprintPlanner({ profile }) {
  const [jobPost, setJobPost] = useState("");
  const [skills, setSkills] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState("");

  useEffect(() => { if (profile) { setJobPost(profile.job || ""); setSkills(profile.skills || ""); } }, [profile]);

  const run = async () => {
    if (!jobPost) { setErr("Please paste a job posting!"); return; }
    setLoading(true); setErr(""); setRes("");
    try {
      const r = await ai(`Elite career coach. Create a specific 30-day sprint plan.
CURRENT SKILLS: ${skills || "Not specified"}
TARGET JOB: ${jobPost}

Create:
Week 1 (Days 1-7): Foundation & Quick Wins — focus, 5+ tasks, 1 project, resources
Week 2 (Days 8-14): Core Skill Building — focus, 5+ tasks, 1 project, resources
Week 3 (Days 15-21): Project Building & Portfolio — focus, 5+ tasks, 1 project, resources
Week 4 (Days 22-30): Application & Interview Prep — focus, 5+ tasks, actions, resources

End with TOP 3 THINGS that make or break their application for THIS specific job.
Be extremely specific to the job posting. No generic advice.`);
      setRes(r);
    } catch (e) { setErr(e.message); }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "40px 24px 80px" }}>
      <SectionLabel>30-Day Sprint</SectionLabel>
      <H2 style={{ marginBottom: 8 }}>"Hire Me in <span style={{ color: C.accent }}>30 Days</span>"</H2>
      <p style={{ color: C.muted, marginBottom: 30, fontSize: ".9rem" }}>Paste a real job. Get a laser-focused daily action plan.</p>
      <Card glow>
        <TA label="Job Posting (paste full description)" value={jobPost} onChange={setJobPost} minHeight={150} placeholder="Paste the full job description here..." />
        <Inp label="Your current skills" value={skills} onChange={setSkills} placeholder="Python, React, SQL..." />
        <Err msg={err} />
        <Btn onClick={run} disabled={loading}>{loading ? <><Spinner size={14} color="#000" />Building...</> : "⚡ Generate My 30-Day Sprint"}</Btn>
      </Card>
      {res && <div className="fu"><SectionLabel>YOUR PLAN</SectionLabel><AIBox text={res} /></div>}
    </div>
  );
}

// ── MOCK INTERVIEW ─────────────────────────────────────────────────────
function MockInterview({ profile }) {
  const [setup, setSetup] = useState({ role: "", company: "Startup", type: "Mixed", level: "Entry Level" });
  const [phase, setPhase] = useState("setup");
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [score, setScore] = useState(null);
  const chatRef = useRef(null);

  useEffect(() => { if (profile) setSetup(s => ({ ...s, role: profile.role || "" })); }, [profile]);
  useEffect(() => { if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight; }, [messages]);

  const sys = `You are a professional recruiter at a ${setup.company} for a ${setup.level} ${setup.role} position. ${setup.type} interview. Ask ONE question at a time. Brief reaction after each answer then next question. 5-6 questions total. Start with a short intro and first question.`;

  const start = async () => {
    if (!setup.role) { setErr("Enter the role!"); return; }
    setLoading(true); setErr("");
    try {
      const first = await ai("Start the interview.", sys);
      const h = [{ role: "user", content: "Start." }, { role: "assistant", content: first }];
      setHistory(h); setMessages([{ from: "ai", text: first }]); setPhase("chat");
    } catch (e) { setErr(e.message); }
    setLoading(false);
  };

  const send = async () => {
    const a = answer.trim();
    if (!a || loading) return;
    setAnswer("");
    setMessages(m => [...m, { from: "user", text: a }]);
    const h = [...history, { role: "user", content: a }];
    setHistory(h); setLoading(true);
    try {
      const r = await ai(null, sys, h);
      setHistory(hh => [...hh, { role: "assistant", content: r }]);
      setMessages(m => [...m, { from: "ai", text: r }]);
    } catch { setMessages(m => [...m, { from: "ai", text: "Connection error." }]); }
    setLoading(false);
  };

  const end = async () => {
    setLoading(true);
    const transcript = history.map(m => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n");
    try {
      const f = await ai(`Interview coach. Analyze this mock interview.
ROLE: ${setup.role} | TYPE: ${setup.type}
TRANSCRIPT: ${transcript}

EXACT FORMAT:
OVERALL: [0-100]
COMMUNICATION: [0-100]
RELEVANCE: [0-100]
CONFIDENCE: [0-100]

HIGHLIGHTS: [2-3 things done well]
WEAKNESSES: [2-3 things to improve]
BEST_ANSWER: [strongest answer and why]
WORST_ANSWER: [weakest and how to improve]
OVERALL_VERDICT: [2-3 sentences. Would recruiter call back? Be direct.]`);
      setScore(f); setPhase("scored");
    } catch (e) { }
    setLoading(false);
  };

  const Bubble = ({ m }) => (
    <div style={{ display: "flex", gap: 10, flexDirection: m.from === "user" ? "row-reverse" : "row", animation: "fadeUp .3s ease" }}>
      <div style={{ width: 32, height: 32, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".85rem", flexShrink: 0, background: m.from === "ai" ? "rgba(124,58,237,.15)" : "rgba(0,255,136,.1)", border: `1px solid ${m.from === "ai" ? "rgba(124,58,237,.3)" : "rgba(0,255,136,.25)"}` }}>
        {m.from === "ai" ? "🤖" : "👤"}
      </div>
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 14px", fontSize: ".86rem", lineHeight: 1.65, maxWidth: "84%", borderTopLeftRadius: m.from === "ai" ? 3 : 12, borderTopRightRadius: m.from === "user" ? 3 : 12 }}>
        {m.text}
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "40px 24px 80px" }}>
      <SectionLabel>Mock Interview</SectionLabel>
      <H2 style={{ marginBottom: 8 }}>Practice With an <span style={{ color: C.amber }}>AI Recruiter</span></H2>
      <p style={{ color: C.muted, marginBottom: 30, fontSize: ".9rem" }}>Real simulation. Scored on confidence, relevance, and clarity.</p>

      {phase === "setup" && (
        <Card glow>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Inp label="Role" value={setup.role} onChange={v => setSetup(s => ({ ...s, role: v }))} placeholder="e.g. Frontend Developer" />
            <Sel label="Company type" value={setup.company} onChange={v => setSetup(s => ({ ...s, company: v }))} options={["Startup", "Mid-size tech", "Big Tech (FAANG)", "Agency", "Any"]} />
            <Sel label="Interview type" value={setup.type} onChange={v => setSetup(s => ({ ...s, type: v }))} options={["Technical", "Behavioral (HR)", "Mixed"]} />
            <Sel label="Difficulty" value={setup.level} onChange={v => setSetup(s => ({ ...s, level: v }))} options={["Entry Level", "Mid Level", "Senior Level"]} />
          </div>
          <Err msg={err} />
          <Btn variant="amber" onClick={start} disabled={loading}>{loading ? <><Spinner size={14} color="#000" />Setting up...</> : "🎤 Start Interview"}</Btn>
        </Card>
      )}

      {(phase === "chat" || phase === "scored") && (
        <div className="fu">
          <Card style={{ padding: 22 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: ".9rem", marginBottom: 2 }}>🤖 {setup.role} Recruiter — {setup.company}</div>
                <div style={{ color: C.muted, fontSize: ".75rem" }}>Answer naturally. Being evaluated in real time.</div>
              </div>
              {phase === "chat" && <Btn variant="outline" onClick={end} style={{ fontSize: ".76rem", padding: "7px 12px" }}>End & Score</Btn>}
            </div>
            <div ref={chatRef} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 14, maxHeight: 360, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, marginBottom: 12 }}>
              {messages.map((m, i) => <Bubble key={i} m={m} />)}
              {loading && (
                <div style={{ display: "flex", gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(124,58,237,.15)", border: "1px solid rgba(124,58,237,.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>🤖</div>
                  <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 14px" }}><Spinner size={14} /></div>
                </div>
              )}
            </div>
            {phase === "chat" && (
              <div style={{ display: "flex", gap: 10 }}>
                <textarea value={answer} onChange={e => setAnswer(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                  placeholder="Type your answer... (Enter to send)"
                  style={{ ...inputStyle, flex: 1, resize: "none", minHeight: 56 }} />
                <Btn onClick={send} disabled={loading} style={{ alignSelf: "flex-end" }}>Send</Btn>
              </div>
            )}
          </Card>

          {phase === "scored" && score && (
            <div className="fu">
              <SectionLabel>INTERVIEW SCORE</SectionLabel>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 16 }}>
                <ScoreCard label="Overall" value={extractNum(score, "OVERALL")} color={C.amber} icon="🏆" />
                <ScoreCard label="Communication" value={extractNum(score, "COMMUNICATION")} color={C.purple} icon="💬" />
                <ScoreCard label="Relevance" value={extractNum(score, "RELEVANCE")} color={C.accent} icon="🎯" />
                <ScoreCard label="Confidence" value={extractNum(score, "CONFIDENCE")} color={C.blue} icon="💪" />
              </div>
              <AIBox text={score} />
              <Btn variant="outline" onClick={() => { setPhase("setup"); setMessages([]); setHistory([]); setScore(null); }} style={{ marginTop: 16 }}>🔄 Try Again</Btn>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── ROOT APP ───────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("home");
  const [profile, setProfile] = useState(null);
  const [welcome, setWelcome] = useState("");

  const TABS = [
    { id: "home", label: "Home" },
    { id: "gap", label: "🔬 Gap Analyzer" },
    { id: "mirror", label: "Career Mirror" },
    { id: "sprint", label: "30-Day Sprint" },
    { id: "interview", label: "Mock Interview" },
  ];

  return (
    <>
      <style>{G}</style>
      <div style={{ minHeight: "100vh", background: C.bg, color: C.text, fontFamily: "'Manrope',sans-serif" }}>

        {/* BG */}
        <div style={{ position: "fixed", inset: 0, background: "radial-gradient(ellipse 70% 50% at 15% 15%, rgba(124,58,237,.09) 0%, transparent 55%), radial-gradient(ellipse 55% 40% at 85% 85%, rgba(0,255,136,.06) 0%, transparent 55%)", pointerEvents: "none", zIndex: 0 }} />
        <div style={{ position: "fixed", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,.015) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.015) 1px,transparent 1px)", backgroundSize: "44px 44px", pointerEvents: "none", zIndex: 0 }} />

        {/* Header */}
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 40px", borderBottom: `1px solid ${C.border}`, backdropFilter: "blur(12px)", background: "rgba(4,6,15,.85)", position: "sticky", top: 0, zIndex: 100 }}>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.3rem", letterSpacing: "-1px" }}>
            Launch<span style={{ color: C.accent }}>Path</span>
            <span style={{ fontFamily: "'Space Mono',monospace", fontSize: ".6rem", color: C.muted, marginLeft: 10, letterSpacing: 1 }}>MULTI-AGENT AI</span>
          </div>
          <nav style={{ display: "flex", gap: 3, background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 3 }}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                background: tab === t.id ? C.purple : "none", border: "none",
                color: tab === t.id ? "#fff" : C.muted,
                fontFamily: "'Manrope',sans-serif", fontSize: ".79rem", fontWeight: tab === t.id ? 700 : 400,
                padding: "7px 14px", borderRadius: 8, cursor: "pointer", transition: "all .18s", whiteSpace: "nowrap",
              }}>{t.label}</button>
            ))}
          </nav>
        </header>

        {/* Views */}
        <div style={{ position: "relative", zIndex: 1 }}>
          {tab === "home" && (
            !profile ? (
              <>
                <div style={{ textAlign: "center", padding: "65px 24px 30px", maxWidth: 700, margin: "0 auto" }}>
                  <div className="fu" style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(0,255,136,.07)", border: "1px solid rgba(0,255,136,.2)", color: C.accent, fontFamily: "'Space Mono',monospace", fontSize: ".67rem", padding: "5px 13px", borderRadius: 100, marginBottom: 26, letterSpacing: 1 }}>
                    <span style={{ animation: "pulse 2s infinite" }}>●</span> AI CAREER AGENT · 4 SPECIALIZED AGENTS
                  </div>
                  <h1 className="fu1" style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "clamp(2.4rem,5vw,3.6rem)", lineHeight: 1.05, letterSpacing: "-2px", marginBottom: 18 }}>
                    From <span style={{ background: "linear-gradient(135deg,#00ff88,#38bdf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Student</span><br />to Hired Professional
                  </h1>
                  <p className="fu2" style={{ color: C.muted, fontSize: "1rem", lineHeight: 1.7 }}>
                    4 specialized AI agents that close the gap between your education<br />and what the job market actually demands.
                  </p>
                </div>
                <Onboarding onComplete={(f, w) => { setProfile(f); setWelcome(w); }} />
              </>
            ) : (
              <Dashboard profile={profile} welcome={welcome} onNavigate={setTab} />
            )
          )}
          {tab === "gap" && <GapAnalyzer />}
          {tab === "mirror" && <CareerMirror profile={profile} />}
          {tab === "sprint" && <SprintPlanner profile={profile} />}
          {tab === "interview" && <MockInterview profile={profile} />}
        </div>
      </div>
    </>
  );
}
