// App.js
import React, { useEffect, useState, createContext, useContext } from "react";
import { LogOut, Trophy, UploadCloud, Search, CheckCircle } from "lucide-react";

/*
  EcoLearn prototype App.js
  - Topic search (NEP-aligned modules)
  - Practical tasks + proof upload (photo/video preview & validation)
  - Mini quiz per module (2-3 MCQs)
  - Points, badges, progress, leaderboard
  - Persists to localStorage
  - Students: Ritesh, Sushant, Divyanshu, Tanisha, Aishani, Khushi, Shudhanshu, Himanshu
  - Teacher: Karan
  - Added: Dedicated Teacher Dashboard with approval workflow
*/

const AppContext = createContext();
const useApp = () => useContext(AppContext);

// ---------- Dummy NEP-aligned modules (short practical theory + tasks + quiz) ----------
const MODULES = [
  {
    id: "rainwater",
    title: "Rainwater Harvesting",
    aliases: ["rainwater", "rain water", "harvesting", "water harvesting"],
    theory:
      "Rainwater harvesting means collecting and storing rainwater for later use. It helps conserve water, reduce runoff, and recharge groundwater. Practical focus: short steps to observe and create small models. (100-150 words approx.)",
    practical: [
      "Observe existing rainwater harvesting systems in your locality or home.",
      "Make a small model using bottles to demonstrate collection and storage.",
      "Measure how much water you collect in a cup after a short simulated 'rain'."
    ],
    actionPrompt:
      "Upload a photo/video of an existing rainwater harvesting setup you observed or your small model.",
    quiz: [
      {
        q: "Which of these helps recharge groundwater?",
        options: ["Paved concrete", "Rainwater recharge pits", "Draining to sewer", "Burning leaves"],
        correct: 1
      },
      {
        q: "Best first step to start rainwater harvesting at home?",
        options: ["Build a well", "Install gutters and a collection tank", "Plant a tree", "Use more water"],
        correct: 1
      }
    ],
    reward: { pointsQuiz: 10, pointsAction: 25, badge: "rainwater-hero" }
  },
  {
    id: "waste",
    title: "Waste Management & Segregation",
    aliases: ["waste", "segregation", "garbage", "plastic", "recycling"],
    theory:
      "Waste segregation means separating biodegradable and non-biodegradable waste at source. Practical steps: observe bins, separate kitchen waste, and start composting. The goal: small habit changes with measurable impact.",
    practical: [
      "Note the bins used at home: bin labels/colors and where items are thrown.",
      "Start separating kitchen waste and collect in a separate container for compost.",
      "Make a small compost jar at home to observe decomposition."
    ],
    actionPrompt: "Upload a photo of separated waste at home or your compost setup.",
    quiz: [
      {
        q: "Which item should go in the biodegradable bin?",
        options: ["Plastic bottle", "Used tea leaves", "Glass bottle", "Aluminium foil"],
        correct: 1
      },
      {
        q: "What is the advantage of composting kitchen waste?",
        options: ["Creates hazardous waste", "Produces fertile soil", "Increases landfill", "Pollutes water"],
        correct: 1
      }
    ],
    reward: { pointsQuiz: 10, pointsAction: 20, badge: "waste-champion" }
  },
  {
    id: "climate",
    title: "Climate Change Basics",
    aliases: ["climate", "climate change", "global warming"],
    theory:
      "Climate change refers to long-term shifts in temperatures and weather patterns, mainly due to human activities. Practical learning focuses on local observations and everyday actions that reduce emissions.",
    practical: [
      "Observe any changes in local weather or unusual patterns over a month.",
      "List everyday activities in your home that use energy and note ways to reduce usage.",
      "Try switching off unused lights/appliances for one day and note observations."
    ],
    actionPrompt: "Upload a short note (photo of your observation or a small video) showing an action you took to reduce energy.",
    quiz: [
      {
        q: "Which gas is a major contributor to global warming?",
        options: ["Helium", "Carbon Dioxide", "Nitrogen", "Neon"],
        correct: 1
      },
      {
        q: "Best immediate action to reduce household emissions:",
        options: ["Leave appliances on", "Switch off unused lights", "Use more plastic", "Drive more"],
        correct: 1
      }
    ],
    reward: { pointsQuiz: 10, pointsAction: 15, badge: "climate-actor" }
  }
];

// ---------- Default students & teachers ----------
const DEFAULT_STUDENTS = [
  "Ritesh",
  "Sushant",
  "Divyanshu",
  "Tanisha",
  "Aishani",
  "Khushi",
  "Shudhanshu",
  "Himanshu"
];
const DEFAULT_TEACHERS = ["Karan"];

// ---------- Helpers for localStorage ----------
const LS_POINTS = "ecolearn_points_v2";
const LS_BADGES = "ecolearn_badges_v2";
const LS_MODULE_PROGRESS = "ecolearn_progress_v2";
const LS_PROOFS = "ecolearn_proofs_v2";

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}
function saveJSON(key, obj) {
  try {
    localStorage.setItem(key, JSON.stringify(obj));
  } catch (e) {}
}

// ---------- App Root ----------
export default function App() {
  const [role, setRole] = useState(null); // null | 'student' | 'teacher'
  const [activeUser, setActiveUser] = useState(null);

  // points: { name: points }
  const [points, setPoints] = useState(() =>
    loadJSON(LS_POINTS, DEFAULT_STUDENTS.reduce((a, s) => ((a[s] = 50), a), {}))
  );

  // badges: { name: [badgeId] }
  const [badges, setBadges] = useState(() => loadJSON(LS_BADGES, DEFAULT_STUDENTS.reduce((a, s) => ((a[s] = []), a), {})));

  // module progress/tracking: { name: { moduleId: { quizDone: bool, actionDone: bool, proofs: [filemeta] } } }
  const [progress, setProgress] = useState(() => loadJSON(LS_MODULE_PROGRESS, initializeProgress(DEFAULT_STUDENTS)));

  // proofs (store metadata & objectURLs) - file meta will include status: 'pending'|'approved'|'rejected'
  const [proofs, setProofs] = useState(() => loadJSON(LS_PROOFS, {}));

  // announcements (simple local array for teacher -> students)
  const [announcements, setAnnouncements] = useState([]);

  // persist changes
  useEffect(() => saveJSON(LS_POINTS, points), [points]);
  useEffect(() => saveJSON(LS_BADGES, badges), [badges]);
  useEffect(() => saveJSON(LS_MODULE_PROGRESS, progress), [progress]);
  useEffect(() => saveJSON(LS_PROOFS, proofs), [proofs]);

  // login/logout
  const login = (type, name) => {
    setRole(type);
    setActiveUser(name);
  };
  const logout = () => {
    setRole(null);
    setActiveUser(null);
  };

  // add points for a student
  const addPoints = (name, pts) => {
    setPoints((p) => ({ ...p, [name]: (p[name] || 0) + pts }));
  };

  // mark quiz done for module for student; award quiz points if first time
  const completeQuiz = (name, moduleId, pts) => {
    setProgress((prev) => {
      const student = prev[name] || {};
      const mod = { ...(student[moduleId] || { quizDone: false, actionDone: false, proofs: [] }) };
      if (mod.quizDone) return prev; // already done
      mod.quizDone = true;
      const next = { ...prev, [name]: { ...student, [moduleId]: mod } };
      // award points
      setPoints((p) => ({ ...p, [name]: (p[name] || 0) + (pts || 10) }));
      return next;
    });
  };

  // submit action proof (fileMeta includes id, name, type, url), now marks as PENDING for teacher review
  const submitProof = (name, moduleId, fileMeta) => {
    setProgress((prev) => {
      const student = prev[name] || {};
      const mod = { ...(student[moduleId] || { quizDone: false, actionDone: false, proofs: [] }) };
      // store proof locally but mark actionDone only after teacher approves
      mod.proofs = [...(mod.proofs || []), { ...fileMeta, status: "pending" }];
      const next = { ...prev, [name]: { ...student, [moduleId]: mod } };
      // store proof meta separately for display
      setProofs((pr) => {
        const key = `${name}__${moduleId}`;
        const arr = pr[key] || [];
        return { ...pr, [key]: [...arr, { ...fileMeta, status: "pending", moduleId, student: name }] };
      });
      return next;
    });
  };

  // Teacher approves a proof: awards points & badge (only first approval counts)
  const approveProof = (studentName, moduleId, proofId) => {
    setProofs((pr) => {
      const key = `${studentName}__${moduleId}`;
      const arr = (pr[key] || []).map((p) => (p.id === proofId ? { ...p, status: "approved", reviewedAt: new Date().toISOString() } : p));
      return { ...pr, [key]: arr };
    });

    setProgress((prev) => {
      const student = prev[studentName] || {};
      const mod = { ...(student[moduleId] || { quizDone: false, actionDone: false, proofs: [] }) };
      // mark actionDone true
      mod.actionDone = true;
      // also mark proof inside progress
      mod.proofs = (mod.proofs || []).map((p) => (p.id === proofId ? { ...p, status: "approved", reviewedAt: new Date().toISOString() } : p));
      const next = { ...prev, [studentName]: { ...student, [moduleId]: mod } };
      // award points and badge (guard against duplicate badge)
      const moduleDef = MODULES.find((m) => m.id === moduleId);
      if (moduleDef) {
        setPoints((p) => ({ ...p, [studentName]: (p[studentName] || 0) + (moduleDef.reward.pointsAction || 20) }));
        setBadges((b) => {
          const cur = b[studentName] || [];
          if (!cur.includes(moduleDef.reward.badge)) return { ...b, [studentName]: [...cur, moduleDef.reward.badge] };
          return b;
        });
      }
      return next;
    });
  };

  const rejectProof = (studentName, moduleId, proofId, reason) => {
    setProofs((pr) => {
      const key = `${studentName}__${moduleId}`;
      const arr = (pr[key] || []).map((p) => (p.id === proofId ? { ...p, status: "rejected", reviewedAt: new Date().toISOString(), reason } : p));
      return { ...pr, [key]: arr };
    });

    setProgress((prev) => {
      const student = prev[studentName] || {};
      const mod = { ...(student[moduleId] || { quizDone: false, actionDone: false, proofs: [] }) };
      mod.proofs = (mod.proofs || []).map((p) => (p.id === proofId ? { ...p, status: "rejected", reviewedAt: new Date().toISOString(), reason } : p));
      const next = { ...prev, [studentName]: { ...student, [moduleId]: mod } };
      return next;
    });
  };

  // Module progress helper
  const getModuleCompletionPercent = (name) => {
    const studentModules = progress[name] || {};
    const total = MODULES.length;
    let done = 0;
    MODULES.forEach((m) => {
      const mod = studentModules[m.id];
      if (mod && mod.quizDone && mod.actionDone) done += 1;
    });
    return Math.round((done / total) * 100);
  };

  // leaderboard (sorted students by points)
  const leaderboard = Object.keys(points)
    .map((name) => ({ name, points: points[name] }))
    .sort((a, b) => b.points - a.points);

  return (
    <AppContext.Provider
      value={{
        role,
        activeUser,
        login,
        logout,
        points,
        badges,
        progress,
        proofs,
        announcements,
        addPoints,
        completeQuiz,
        submitProof,
        approveProof,
        rejectProof,
        getModuleCompletionPercent,
        leaderboard,
        setActiveUser,
        setAnnouncements
      }}
    >
      <div className="min-h-screen bg-[#E5F8ED] text-[#222]">
        {!role ? <RoleSelection /> : role === "teacher" ? <TeacherDashboard /> : <MainApp />}
      </div>
    </AppContext.Provider>
  );
}

// initialize progress structure
function initializeProgress(students) {
  const map = {};
  students.forEach((s) => {
    map[s] = {};
  });
  return map;
}

// ---------- Role selection ----------
function RoleSelection() {
  const { login } = useApp();
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-6 px-4">
      <h1 className="text-3xl font-bold">EcoLearn — NEP-aligned Practical Learning</h1>
      <p className="text-gray-700">Select who is entering</p>
      <div className="flex gap-6">
        <div className="bg-white p-4 rounded-lg shadow w-72">
          <h3 className="font-semibold mb-2 text-center">Students</h3>
          <StudentButtons onClick={(name) => login("student", name)} />
        </div>
        <div className="bg-white p-4 rounded-lg shadow w-72">
          <h3 className="font-semibold mb-2 text-center">Teachers</h3>
          <TeacherButtons onClick={(name) => login("teacher", name)} />
        </div>
      </div>
      <p className="text-sm text-gray-600 mt-4">Prototype: click name to enter. No password required.</p>
    </div>
  );
}

function StudentButtons({ onClick }) {
  const students = DEFAULT_STUDENTS;
  return (
    <div className="flex flex-wrap gap-2 justify-center">
      {students.map((s) => (
        <button key={s} onClick={() => onClick(s)} className="px-3 py-2 bg-green-500 text-white rounded-md hover:bg-green-600">
          {s}
        </button>
      ))}
    </div>
  );
}
function TeacherButtons({ onClick }) {
  return (
    <div className="flex flex-col items-center gap-2">
      {DEFAULT_TEACHERS.map((t) => (
        <button key={t} onClick={() => onClick(t)} className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600">
          {t}
        </button>
      ))}
    </div>
  );
}

// ---------- Top header ----------
function Header() {
  const { role, activeUser, logout, points, setActiveUser } = useApp();
  const students = DEFAULT_STUDENTS;
  return (
    <header className="bg-white shadow-sm sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-green-500 w-10 h-10 flex items-center justify-center text-white font-bold">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold">EcoLearn</div>
            <div className="text-xs text-gray-600">Practical NEP-aligned environmental learning</div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-700">
            <div>
              {role === "student" ? "Student" : "Teacher"}: <span className="font-semibold">{activeUser}</span>
            </div>
            {role === "student" && <div className="text-xs text-gray-500">Points: {points[activeUser] || 0}</div>}
          </div>

          {role === "student" && (
            <select value={activeUser} onChange={(e) => setActiveUser(e.target.value)} className="border rounded px-2 py-1 text-sm">
              {students.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}

          <button onClick={logout} className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded">
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

// ---------- Main application (student view) ----------
function MainApp() {
  const { role } = useApp();
  return (
    <div>
      <Header />
      <div className="max-w-6xl mx-auto p-4">
        <div className="grid md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <SearchAndModuleArea />
          </div>
          <div>
            <RightSidebar />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Teacher Dashboard ----------
function TeacherDashboard() {
  const { activeUser, points, badges, progress, proofs, leaderboard, approveProof, rejectProof, getModuleCompletionPercent, announcements, setAnnouncements } = useApp();
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState("");

  const avgPoints = Math.round(Object.values(points).reduce((a, b) => a + b, 0) / Object.keys(points).length || 0);
  const totalStudents = Object.keys(points).length;

  const completionRates = Object.keys(points).map((s) => ({ name: s, percent: getModuleCompletionPercent(s) }));
  const overallCompletion = Math.round(completionRates.reduce((a, b) => a + b.percent, 0) / (completionRates.length || 1));

  // gather pending proofs
  const pending = [];
  Object.keys(proofs).forEach((k) => {
    (proofs[k] || []).forEach((p) => {
      if (p.status === "pending") pending.push(p);
    });
  });

  const handleSendAnnouncement = () => {
    if (!message.trim()) return;
    const ann = { id: Date.now(), text: message.trim(), createdAt: new Date().toISOString() };
    setAnnouncements((a) => [ann, ...a]);
    setMessage("");
    alert("Announcement sent to class (prototype)");
  };

  return (
    <div>
      <Header />
      <div className="max-w-6xl mx-auto p-4 space-y-4">
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded shadow">
            <div className="text-sm text-gray-500">Total Students</div>
            <div className="font-bold text-2xl">{totalStudents}</div>
          </div>
          <div className="bg-white p-4 rounded shadow">
            <div className="text-sm text-gray-500">Average Eco-Points</div>
            <div className="font-bold text-2xl">{avgPoints}</div>
          </div>
          <div className="bg-white p-4 rounded shadow">
            <div className="text-sm text-gray-500">Overall Completion</div>
            <div className="font-bold text-2xl">{overallCompletion}%</div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <div className="bg-white p-4 rounded shadow mb-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold">Student Progress</h4>
                <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search student" className="border px-2 py-1 rounded text-sm" />
              </div>

              <table className="w-full mt-3 text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500">
                    <th>Name</th>
                    <th>Points</th>
                    <th>Completion</th>
                    <th>Badges</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(points)
                    .filter((n) => n.toLowerCase().includes(filter.toLowerCase()))
                    .map((n) => (
                      <tr key={n} className="border-t">
                        <td className="py-2">{n}</td>
                        <td className="py-2">{points[n] || 0}</td>
                        <td className="py-2">{getModuleCompletionPercent(n)}%</td>
                        <td className="py-2 text-xs">{(badges[n] || []).join(", ") || "—"}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white p-4 rounded shadow">
              <h4 className="font-semibold mb-2">Pending Proofs ({pending.length})</h4>
              {pending.length === 0 && <div className="text-sm text-gray-500">No pending proofs.</div>}
              <div className="grid md:grid-cols-2 gap-3">
                {pending.map((p) => (
                  <div key={p.id} className="border rounded p-2">
                    <div className="flex gap-3">
                      <div className="w-28 h-20 overflow-hidden rounded bg-gray-100">
                        {p.type.startsWith("image/") ? (
                          <img src={p.url} alt={p.name} className="object-cover w-full h-full" />
                        ) : (
                          <video src={p.url} className="w-full h-full" controls />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{p.student}</div>
                        <div className="text-xs text-gray-500">Module: {p.moduleId}</div>
                        <div className="text-xs text-gray-500">Uploaded: {new Date(p.uploadedAt).toLocaleString()}</div>
                        <div className="mt-2 flex gap-2">
                          <button onClick={() => approveProof(p.student, p.moduleId, p.id)} className="px-2 py-1 bg-green-500 text-white rounded text-sm">Approve</button>
                          <button onClick={() => rejectProof(p.student, p.moduleId, p.id, "Not sufficient evidence")} className="px-2 py-1 bg-red-500 text-white rounded text-sm">Reject</button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="bg-white p-4 rounded shadow mb-4">
              <h4 className="font-semibold mb-2">Leaderboard</h4>
              <ol className="list-decimal pl-5 text-sm">
                {leaderboard.slice(0, 8).map((r) => (
                  <li key={r.name} className={`mb-1 ${r.name === activeUser ? "font-semibold text-green-700" : ""}`}>
                    {r.name} — {r.points} pts
                  </li>
                ))}
              </ol>
            </div>

            <div className="bg-white p-4 rounded shadow mb-4">
              <h4 className="font-semibold mb-2">Announcements</h4>
              <div className="space-y-2">
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write announcement..." className="w-full border rounded p-2 text-sm" rows={3} />
                <button onClick={handleSendAnnouncement} className="px-3 py-1 bg-blue-600 text-white rounded">Send</button>
              </div>
              <div className="mt-3 text-sm">
                {announcements.length === 0 && <div className="text-gray-500">No announcements yet.</div>}
                {announcements.map((a) => (
                  <div key={a.id} className="border-t pt-2 mt-2">
                    <div className="text-xs text-gray-500">{new Date(a.createdAt).toLocaleString()}</div>
                    <div>{a.text}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-4 rounded shadow">
              <h4 className="font-semibold mb-2">Quick Stats</h4>
              <div className="text-sm">Avg Points: {avgPoints}</div>
              <div className="text-sm">Overall Completion: {overallCompletion}%</div>
              <div className="text-sm">Pending Proofs: {pending.length}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Search and Module UI ----------
function SearchAndModuleArea() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(MODULES);
  const { role } = useApp();

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      setResults(MODULES);
      return;
    }
    // simple alias based matching
    const matches = MODULES.filter((m) => {
      if (m.title.toLowerCase().includes(q)) return true;
      return m.aliases.some((a) => a.includes(q));
    });
    setResults(matches);
  }, [query]);

  return (
    <div>
      <div className="bg-white rounded-xl p-4 shadow mb-4">
        <div className="flex items-center gap-2">
          <Search className="w-5 h-5 text-gray-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Environmental Topics (e.g., Rainwater harvesting, Waste management)"
            className="w-full outline-none px-2 py-2"
          />
        </div>
      </div>

      <div className="space-y-4">
        {results.length === 0 && <div className="bg-white p-4 rounded shadow">No modules found for this query.</div>}
        {results.map((m) => (
          <ModuleCard key={m.id} module={m} />
        ))}
      </div>
    </div>
  );
}

function ModuleCard({ module }) {
  const { activeUser, progress } = useApp();
  const studMod = (progress[activeUser] || {})[module.id] || {};
  const percent = computeModulePercent(studMod);
  return (
    <div className="bg-white rounded-xl p-4 shadow">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-lg">{module.title}</h3>
          <p className="text-sm text-gray-600 mt-2">{module.theory}</p>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500">Progress</div>
          <div className="font-semibold text-green-600">{percent}%</div>
        </div>
      </div>

      <div className="mt-4 grid md:grid-cols-3 gap-3">
        <div className="md:col-span-2">
          <h4 className="font-medium mb-2">Practical Steps</h4>
          <ol className="list-decimal pl-5 text-sm text-gray-700 space-y-1">
            {module.practical.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>

        <div>
          <div className="bg-gray-50 rounded p-3">
            <div className="text-sm font-medium">Action Task</div>
            <p className="text-xs text-gray-600 my-2">{module.actionPrompt}</p>
            <ModuleActions module={module} />
          </div>
        </div>
      </div>

      <div className="mt-4">
        <ModuleQuiz module={module} />
      </div>
    </div>
  );
}
function computeModulePercent(mod) {
  if (!mod) return 0;
  const steps = ["quizDone", "actionDone"];
  let done = 0;
  steps.forEach((s) => {
    if (mod[s]) done += 1;
  });
  return Math.round((done / steps.length) * 100);
}

// ---------- Module Actions (upload proof) ----------
function ModuleActions({ module }) {
  const { activeUser, submitProof, proofs } = useApp();
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  const key = `${activeUser}__${module.id}`;
  const stored = proofs[key] || [];

  const handleFile = (e) => {
    setError("");
    const f = e.target.files[0];
    if (!f) return;
    // validation: type & size (< 15MB)
    const allowed = ["image/", "video/"];
    if (!allowed.some((t) => f.type.startsWith(t))) {
      setError("Only image or video files are allowed.");
      return;
    }
    if (f.size > 15 * 1024 * 1024) {
      setError("File too large. Max 15MB.");
      return;
    }
    const meta = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: f.name,
      type: f.type,
      size: f.size,
      url: URL.createObjectURL(f),
      uploadedAt: new Date().toISOString()
    };
    setFile({ raw: f, meta });
  };

  const handleSubmit = () => {
    if (!file) {
      setError("Choose a file to upload as proof.");
      return;
    }
    // Submit as pending for teacher review
    submitProof(activeUser, module.id, file.meta);
    setFile(null);
    setError("");
    alert("Proof submitted and marked pending for teacher review.");
  };

  return (
    <div className="space-y-2">
      <input type="file" accept="image/*,video/*" onChange={handleFile} />
      {file && (
        <div className="mt-2 flex items-center gap-3">
          <div className="w-24 h-24 overflow-hidden rounded">
            {file.meta.type.startsWith("image/") ? (
              <img src={file.meta.url} alt="preview" className="object-cover w-full h-full" />
            ) : (
              <video src={file.meta.url} className="w-full h-full" controls />
            )}
          </div>
          <div>
            <div className="text-sm font-medium">{file.meta.name}</div>
            <div className="text-xs text-gray-500">{Math.round(file.meta.size / 1024)} KB</div>
            <div className="mt-2">
              <button onClick={handleSubmit} className="px-3 py-1 bg-green-500 text-white rounded">
                <UploadCloud className="inline-block w-4 h-4 mr-1" /> Submit Proof (will be reviewed)
              </button>
            </div>
          </div>
        </div>
      )}
      {error && <div className="text-sm text-red-600">{error}</div>}

      {stored.length > 0 && (
        <div className="mt-3 text-sm">
          <div className="font-medium">Your submitted proofs</div>
          <div className="flex gap-2 mt-2 flex-wrap">
            {stored.map((p) => (
              <div key={p.id} className="w-24 h-24 border rounded overflow-hidden relative">
                {p.type.startsWith("image/") ? (
                  <img src={p.url} alt={p.name} className="object-cover w-full h-full" />
                ) : (
                  <video src={p.url} className="w-full h-full" controls />
                )}
                <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-30 text-white text-xs text-center">{p.status || "pending"}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Module Quiz ----------
function ModuleQuiz({ module }) {
  const { activeUser, progress, completeQuiz } = useApp();
  const studentModule = (progress[activeUser] || {})[module.id] || {};
  const [cur, setCur] = useState(0);
  const [selected, setSelected] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    // reset view when module changes
    setCur(0);
    setSelected(null);
    setShowResult(false);
    setScore(0);
  }, [module.id, activeUser]);

  const questions = module.quiz || [];

  const submitAnswer = () => {
    if (selected === null) return;
    const isCorrect = selected === questions[cur].correct;
    if (isCorrect) setScore((s) => s + 1);

    // move next or finish
    if (cur < questions.length - 1) {
      setCur((c) => c + 1);
      setSelected(null);
    } else {
      // finish
      setShowResult(true);
      // award quiz points only if not already done
      if (!studentModule.quizDone) completeQuiz(activeUser, module.id, module.reward.pointsQuiz || module.reward.pointsQuiz);
    }
  };

  if (showResult) {
    return (
      <div className="mt-3 p-3 bg-gray-50 rounded">
        <div className="flex items-center gap-3">
          <CheckCircle className="w-6 h-6 text-green-600" />
          <div>
            <div className="font-semibold">Quiz completed</div>
            <div className="text-sm text-gray-700">Score: {score} / {questions.length}</div>
          </div>
        </div>
      </div>
    );
  }

  if (questions.length === 0) return null;

  return (
    <div className="mt-4 bg-white rounded p-3 border">
      <div className="text-sm text-gray-600 mb-2">Quiz — practical questions</div>
      <div className="font-medium">{questions[cur].q}</div>
      <div className="mt-2 space-y-2">
        {questions[cur].options.map((opt, i) => (
          <div
            key={i}
            onClick={() => setSelected(i)}
            className={`p-2 rounded border cursor-pointer ${selected === i ? "bg-green-50 border-green-400" : "bg-white border-gray-200"}`}
          >
            {opt}
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-end">
        <button onClick={submitAnswer} className="px-3 py-1 bg-green-500 text-white rounded disabled:opacity-50" disabled={selected === null}>
          {cur < questions.length - 1 ? "Submit" : "Finish"}
        </button>
      </div>
    </div>
  );
}

// ---------- Right Sidebar: Leaderboard & Badges & Progress ----------
function RightSidebar() {
  const { activeUser, leaderboard, badges, points, getModuleCompletionPercent } = useApp();
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl p-4 shadow">
        <h4 className="font-semibold mb-2">Leaderboard</h4>
        <ol className="list-decimal pl-5 space-y-1 text-sm">
          {leaderboard.slice(0, 8).map((r, idx) => (
            <li key={r.name} className={`${r.name === activeUser ? "font-semibold text-green-700" : ""}`}>
              {r.name} — {r.points} pts
            </li>
          ))}
        </ol>
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h4 className="font-semibold mb-2">Your Badges</h4>
        <div className="flex gap-2 flex-wrap">
          {(badges[activeUser] || []).length === 0 && <div className="text-sm text-gray-500">No badges yet — complete actions to earn them.</div>}
          {(badges[activeUser] || []).map((b) => (
            <div key={b} className="px-2 py-1 bg-green-50 rounded text-xs border">{b}</div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h4 className="font-semibold mb-2">Module Completion</h4>
        <div className="text-sm">Overall progress: {getModuleCompletionPercent(activeUser)}%</div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h4 className="font-semibold mb-2">Quick Actions</h4>
        <div className="text-sm text-gray-600">Use Search to find modules. Complete quizzes & upload proofs to earn points and badges.</div>
      </div>
    </div>
  );
}
