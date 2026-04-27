import { useState, useRef, useEffect } from "react";

// ─── Data ────────────────────────────────────────────────────────────────────

const STAGES = [
  { id: 0, code: "01", name: "Project Initiation",     short: "Initiation",    color: "#7B9CC4" },
  { id: 1, code: "02", name: "Site Survey",             short: "Survey",        color: "#7BB87B" },
  { id: 2, code: "03", name: "Design & Scope",          short: "Design",        color: "#C4A45A" },
  { id: 3, code: "04", name: "Tender Preparation",      short: "Tender Prep",   color: "#B07A9E" },
  { id: 4, code: "05", name: "Tender Analysis",         short: "Analysis",      color: "#5AAFC4" },
  { id: 5, code: "06", name: "Contract Award",          short: "Award",         color: "#C4714A" },
  { id: 6, code: "07", name: "Pre-Construction",        short: "Pre-Con",       color: "#8FC45A" },
  { id: 7, code: "08", name: "Construction",            short: "Construction",  color: "#C4855A" },
  { id: 8, code: "09", name: "Closeout",                short: "Closeout",      color: "#A07AC4" },
];

// Tasks marked conditional: true are only added when the project has the matching flag set
const DEFAULT_TASKS = {
  0: [
    { text: "Receive project instruction & confirm delivery quarter" },
    { text: "Review project spreadsheet — store type, shopfit type (refit/refresh), store tier (outlet/standard/affluent)" },
    { text: "Complete desktop assessment — existing drawings, lease info, building type" },
    { text: "Check FM repairs log for legacy/ongoing/planned works" },
    { text: "Review Fire Risk Assessment (FRA) for relevant findings" },
    { text: "Review asbestos survey / R&D register" },
    { text: "Identify any works to omit (covered by FM programme)" },
    { text: "Note any constraints — listed building, conservation area, advertisement consent" },
    { text: "Confirm planning/LBC/advertisement consent required and flag on project", conditional: "planning" },
  ],
  1: [
    { text: "Arrange site visit with Regional Manager" },
    { text: "Attend site — carry out measured survey" },
    { text: "Attend site — carry out quasi condition survey" },
    { text: "Attend site — carry out building survey" },
    { text: "Photograph all areas and record key defects/constraints" },
    { text: "Draft email report to Regional Manager with survey findings" },
    { text: "Issue email report to Regional Manager" },
  ],
  2: [
    { text: "Prepare draft schedule of works" },
    { text: "Prepare existing drawings" },
    { text: "Prepare proposed drawings" },
    { text: "Submit planning application / LBC / advertisement consent", conditional: "planning" },
    { text: "Liaise with Regional Manager to review and lock down scope" },
    { text: "Enter soft design freeze — confirm with RM by email" },
    { text: "Finalise drawing package" },
    { text: "Prepare PowerPoint presentation for retail team approval" },
    { text: "Present to retail team — approval sought" },
    { text: "Approval granted — confirm design freeze by email with drawings attached" },
    { text: "Incorporate any changes post-approval (if required) — reissue drawings by email" },
  ],
  3: [
    { text: "Compile full tender pack (schedule of works, drawings, specification)" },
    { text: "Confirm tender list (minimum 3 contractors)" },
    { text: "Issue tender pack to contractors with return date" },
    { text: "Respond to contractor queries / issue any addenda" },
    { text: "Confirm planning/LBC/advertisement consent received", conditional: "planning" },
    { text: "Confirm tender return deadline with all parties" },
  ],
  4: [
    { text: "Receive and check all tender returns" },
    { text: "Chase any missing or incomplete returns" },
    { text: "Carry out tender analysis / cost comparison" },
    { text: "Clarify any anomalies with tenderers" },
    { text: "Prepare trustee report for board approval" },
    { text: "Submit trustee report — obtain board approval" },
  ],
  5: [
    { text: "Board approval confirmed — retain documentation" },
    { text: "Issue letter of intent to preferred contractor" },
    { text: "Agree and execute contract documents" },
    { text: "Confirm contract sum and programme dates" },
    { text: "Notify unsuccessful tenderers" },
  ],
  6: [
    { text: "Confirm contractor insurance certificates received" },
    { text: "Confirm RAMS received and reviewed" },
    { text: "Confirm Construction Phase Plan (CDM) in place" },
    { text: "Submit F10 notification (HSE) if applicable" },
    { text: "Apply for landlord licence to alter if required" },
    { text: "Confirm landlord licence received", conditional: "landlord_licence" },
    { text: "Agree detailed programme with contractor" },
    { text: "Arrange and chair pre-start meeting" },
    { text: "Issue pre-start meeting minutes" },
    { text: "Confirm access arrangements and key holding" },
    { text: "Notify store manager of works programme" },
  ],
  7: [
    { text: "Confirm contractor on site — works commenced" },
    { text: "Carry out first inspection — review progress against programme" },
    { text: "Open and maintain snag/defect log" },
    { text: "Carry out regular site inspections (record and issue notes)" },
    { text: "Review and certify interim payment applications" },
    { text: "Monitor programme — flag any delays to retail team" },
    { text: "Carry out pre-completion inspection" },
    { text: "Issue snagging list to contractor" },
    { text: "Confirm snagging complete — carry out final inspection" },
    { text: "Issue Practical Completion certificate" },
  ],
  8: [
    { text: "Receive O&M manuals, warranties and as-built drawings" },
    { text: "Obtain landlord sign-off / licence compliance confirmation" },
    { text: "Agree final account with contractor" },
    { text: "Issue final payment certificate" },
    { text: "Confirm defects liability period (DLP) start date" },
    { text: "Carry out end-of-DLP inspection" },
    { text: "Issue final defects list — confirm rectification" },
    { text: "Release retention" },
    { text: "Archive project file (drawings, correspondence, certificates)" },
  ],
};

function uid() { return Math.random().toString(36).slice(2, 8); }

// flags: { planning: bool, landlord_licence: bool }
function makeProject(name, type, startStage = 0, flags = {}) {
  return {
    id: uid(), name, type,
    currentStage: startStage,
    createdAt: Date.now(),
    flags: { planning: false, landlord_licence: false, ...flags },
    stages: Object.fromEntries(
      STAGES.map(s => [s.id, {
        tasks: DEFAULT_TASKS[s.id]
          .filter(t => !t.conditional || flags[t.conditional])
          .map((t, i) => ({ id: uid(), text: t.text, done: false, order: i })),
        notes: "",
        unlockedManually: false,
      }])
    ),
    comments: [],
  };
}

function stageProgress(project, sid) {
  const tasks = project.stages[sid].tasks;
  if (!tasks.length) return 0;
  return Math.round(tasks.filter(t => t.done).length / tasks.length * 100);
}

function stageStatus(project, sid) {
  if (sid === 0) return "active";
  const prev = stageProgress(project, sid - 1);
  if (prev === 100) return "active";
  if (project.stages[sid].unlockedManually) return "warned";
  return "locked";
}

function overallProgress(project) {
  const all = STAGES.flatMap(s => project.stages[s.id].tasks);
  return all.length ? Math.round(all.filter(t => t.done).length / all.length * 100) : 0;
}

// ─── Sample data ─────────────────────────────────────────────────────────────

const SAMPLES = (() => {
  const p1 = makeProject("Unit 14 — Westfield", "Refit", 7);
  [0,1,2,3,4,5,6].forEach(s => p1.stages[s].tasks.forEach(t => t.done = true));
  p1.stages[7].tasks[0].done = true;
  p1.stages[7].tasks[1].done = true;
  p1.stages[7].tasks[2].done = true;
  p1.comments = [
    { id: uid(), author: "You", text: "Contractor confirmed start date 28 Apr.", ts: Date.now() - 86400000, stage: 7 },
    { id: uid(), author: "You", text: "First inspection complete — programme on track.", ts: Date.now() - 3600000, stage: 7 },
  ];

  const p2 = makeProject("Unit 7 — Bluewater", "Refresh", 2, { planning: true });
  [0,1].forEach(s => p2.stages[s].tasks.forEach(t => t.done = true));
  p2.stages[2].tasks[0].done = true;
  p2.stages[2].tasks[1].done = true;
  p2.stages[2].tasks[2].done = true;

  const p3 = makeProject("Unit 3B — Brent Cross", "Refit", 3);
  [0,1,2].forEach(s => p3.stages[s].tasks.forEach(t => t.done = true));
  p3.stages[3].tasks[0].done = true;

  return [p1, p2, p3];
})();

const PROJECT_TYPES = ["Refit","Refresh","Defect Resolution","Refurbishment","Other"];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function useWindowWidth() {
  const [w, setW] = useState(typeof window !== "undefined" ? window.innerWidth : 800);
  useEffect(() => {
    const handler = () => setW(window.innerWidth);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return w;
}

function fmtTime(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString("en-GB", { day:"numeric", month:"short" }) + " " +
         d.toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" });
}

// ─── Task item ────────────────────────────────────────────────────────────────

function TaskItem({ task, index, locked, color, onToggle, onDelete, onEdit }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(task.text);
  const inputRef = useRef();
  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);

  const prevDone = index === 0 ? true : null; // handled by parent
  const isLocked = locked;

  function save() { if (val.trim()) onEdit(val.trim()); setEditing(false); }

  return (
    <div style={{
      ...T.taskItem,
      opacity: isLocked ? 0.45 : 1,
      borderLeft: `3px solid ${isLocked ? "#DDD8CF" : task.done ? color : "#E0DBD3"}`,
    }}>
      <button
        style={{ ...T.taskCheck, borderColor: isLocked ? "#C8C2BB" : task.done ? color : "#AAAAAA", background: task.done && !isLocked ? color : "transparent", cursor: isLocked ? "not-allowed" : "pointer" }}
        onClick={() => !isLocked && onToggle()}
        title={isLocked ? "Complete previous task first" : ""}
      >
        {task.done && !isLocked && <span style={T.checkmark}>✓</span>}
        {isLocked && <span style={{ fontSize: 10, color: "#AAA49E" }}>🔒</span>}
      </button>
      {editing ? (
        <input ref={inputRef} style={T.taskEditInput} value={val}
          onChange={e => setVal(e.target.value)}
          onBlur={save} onKeyDown={e => { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(false); }}
        />
      ) : (
        <span style={{ ...T.taskLabel, textDecoration: task.done ? "line-through" : "none", opacity: task.done ? 0.45 : 1 }}
          onDoubleClick={() => !isLocked && setEditing(true)}>
          {task.text}
        </span>
      )}
      {!isLocked && (
        <button style={T.taskDel} onClick={onDelete} title="Remove task">✕</button>
      )}
    </div>
  );
}

// ─── Roadmap view (the main project detail) ───────────────────────────────────

function Roadmap({ project, onUpdate, onBack }) {
  const [activeStage, setActiveStage] = useState(project.currentStage);
  const [newTask, setNewTask] = useState("");
  const [comment, setComment] = useState("");
  const [warnStage, setWarnStage] = useState(null);
  const commentsRef = useRef();
  const wide = useWindowWidth() >= 700;

  const stage = project.stages[activeStage];
  const ribaStage = STAGES[activeStage];
  const status = stageStatus(project, activeStage);

  function update(updated) { onUpdate({ ...project, ...updated }); }

  function toggleTask(taskId) {
    const stages = { ...project.stages };
    const tasks = stages[activeStage].tasks.map(t => t.id === taskId ? { ...t, done: !t.done } : t);
    stages[activeStage] = { ...stages[activeStage], tasks };
    update({ stages });
  }

  function deleteTask(taskId) {
    const stages = { ...project.stages };
    stages[activeStage] = { ...stages[activeStage], tasks: stages[activeStage].tasks.filter(t => t.id !== taskId) };
    update({ stages });
  }

  function editTask(taskId, text) {
    const stages = { ...project.stages };
    stages[activeStage] = { ...stages[activeStage], tasks: stages[activeStage].tasks.map(t => t.id === taskId ? { ...t, text } : t) };
    update({ stages });
  }

  function addTask() {
    if (!newTask.trim()) return;
    const stages = { ...project.stages };
    const tasks = [...stages[activeStage].tasks, { id: uid(), text: newTask.trim(), done: false, order: stages[activeStage].tasks.length }];
    stages[activeStage] = { ...stages[activeStage], tasks };
    update({ stages });
    setNewTask("");
  }

  function saveNote(text) {
    const stages = { ...project.stages };
    stages[activeStage] = { ...stages[activeStage], notes: text };
    update({ stages });
  }

  function postComment() {
    if (!comment.trim()) return;
    const comments = [...(project.comments || []), { id: uid(), author: "You", text: comment.trim(), ts: Date.now(), stage: activeStage }];
    update({ comments });
    setComment("");
    setTimeout(() => commentsRef.current?.scrollTo({ top: 9999, behavior: "smooth" }), 50);
  }

  function trySelectStage(sid) {
    const st = stageStatus(project, sid);
    if (st === "locked") { setWarnStage(sid); return; }
    setActiveStage(sid);
    setWarnStage(null);
  }

  function forceUnlock(sid) {
    const stages = { ...project.stages };
    stages[sid] = { ...stages[sid], unlockedManually: true };
    update({ stages });
    setActiveStage(sid);
    setWarnStage(null);
  }

  function advanceCurrentStage() {
    if (project.currentStage < 7) update({ currentStage: project.currentStage + 1 });
  }

  const prevComplete = activeStage === 0 ? true : stageProgress(project, activeStage - 1) === 100;

  return (
    <div style={T.rmRoot}>
      {/* Back bar */}
      <div style={T.rmTopBar}>
        <button style={T.backBtn} onClick={onBack}>← Dashboard</button>
        <div style={T.rmProjectTitle}>{project.name}</div>
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          <span style={T.rmTypeBadge}>{project.type}</span>
          {project.flags?.tier && <span style={T.metaTag}>{project.flags.tier}</span>}
          {project.flags?.planning && <span style={{ ...T.metaTag, background: "#FEF3E2", color: "#B8763A", borderColor: "#F0C070" }}>Planning</span>}
          {project.flags?.landlord_licence && <span style={{ ...T.metaTag, background: "#F0F4FF", color: "#5A7AC4", borderColor: "#B0C4F0" }}>Licence</span>}
        </div>
      </div>

      {/* Visual pipeline */}
      <div style={T.pipelineWrap}>
        <div style={T.pipelineScroll}>
          {STAGES.map((s, i) => {
            const prog = stageProgress(project, s.id);
            const st = stageStatus(project, s.id);
            const isCurrent = project.currentStage === s.id;
            const isActive = activeStage === s.id;
            const isDone = prog === 100;

            return (
              <div key={s.id} style={{ display: "flex", alignItems: "center" }}>
                {/* Node */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}
                  onClick={() => trySelectStage(s.id)}>
                  <div style={{
                    ...T.pipeNode,
                    background: isDone ? s.color : isCurrent ? s.color + "25" : "#E8E3DC",
                    border: isActive ? `2px solid ${s.color}` : isCurrent ? `2px solid ${s.color}88` : "2px solid #C8C2BB",
                    boxShadow: isActive ? `0 0 16px ${s.color}55` : "none",
                    cursor: "pointer",
                    transform: isActive ? "scale(1.12)" : "scale(1)",
                  }}>
                    {st === "locked" ? (
                      <span style={{ fontSize: 14, opacity: 0.3 }}>🔒</span>
                    ) : isDone ? (
                      <span style={{ fontSize: 16, color: "#fff" }}>✓</span>
                    ) : (
                      <span style={{ fontSize: 13, fontWeight: 800, color: isCurrent ? s.color : "#AAA49E", fontFamily: "monospace" }}>{s.code}</span>
                    )}
                    {/* Progress ring */}
                    {prog > 0 && prog < 100 && (
                      <svg style={{ position: "absolute", top: -2, left: -2, width: 54, height: 54 }} viewBox="0 0 54 54">
                        <circle cx="27" cy="27" r="24" fill="none" stroke={s.color} strokeWidth="2.5"
                          strokeDasharray={`${2 * Math.PI * 24 * prog / 100} ${2 * Math.PI * 24 * (1 - prog / 100)}`}
                          strokeLinecap="round" transform="rotate(-90 27 27)" />
                      </svg>
                    )}
                  </div>
                  <div style={{ ...T.pipeLabel, color: isActive ? s.color : "#555", fontWeight: isActive ? 700 : 400 }}>
                    {s.short}
                  </div>
                  {isCurrent && <div style={{ ...T.pipeCurrDot, background: s.color }} />}
                </div>
                {/* Connector */}
                {i < 7 && (
                  <div style={{
                    ...T.pipeConnector,
                    background: prog === 100 ? `linear-gradient(90deg, ${s.color}, ${STAGES[i+1].color})` : "#DDD8CF",
                  }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Warn banner */}
        {warnStage !== null && stageStatus(project, warnStage) === "locked" && (
          <div style={T.warnBanner}>
            <span style={{ opacity: 0.85 }}>⚠ Stage {STAGES[warnStage - 1].code} is not 100% complete ({stageProgress(project, warnStage - 1)}% done).
            Proceed anyway?</span>
            <button style={T.warnYes} onClick={() => forceUnlock(warnStage)}>Proceed</button>
            <button style={T.warnNo} onClick={() => setWarnStage(null)}>Cancel</button>
          </div>
        )}
      </div>

      {/* Stage detail */}
      <div style={{ ...T.stageDetail, ...(wide ? { flexDirection: "row" } : {}) }}>

        {/* Left col — tasks */}
        <div style={{ ...T.leftCol, ...(wide ? { borderRight: "1px solid #DDD8CF", borderBottom: "none", flex: 1, overflowY: "auto" } : {}) }}>
          <div style={T.stageHeader}>
            <div style={{ ...T.stageColorBar, background: ribaStage.color }} />
            <div>
              <div style={T.stageCode}>{ribaStage.code} — {ribaStage.name}</div>
              <div style={T.stageSub}>{stageProgress(project, activeStage)}% complete
                {status === "warned" && <span style={T.warnedTag}> ⚠ Unlocked early</span>}
              </div>
            </div>
            {project.currentStage === activeStage && activeStage < 7 && stageProgress(project, activeStage) === 100 && (
              <button style={{ ...T.advanceBtn, background: ribaStage.color }} onClick={advanceCurrentStage}>
                Advance →
              </button>
            )}
            {project.currentStage !== activeStage && (
              <button style={{ ...T.setCurrentBtn, borderColor: ribaStage.color, color: ribaStage.color }}
                onClick={() => update({ currentStage: activeStage })}>
                Set current
              </button>
            )}
          </div>

          {/* Progress bar */}
          <div style={T.progTrack}>
            <div style={{ ...T.progFill, width: `${stageProgress(project, activeStage)}%`, background: ribaStage.color }} />
          </div>

          {/* Tasks */}
          <div style={T.taskSection}>
            <div style={T.sectionLabel}>Tasks <span style={{ opacity: 0.35, fontWeight: 400 }}>(double-click to edit)</span></div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {stage.tasks.map((task, i) => {
                const prevTaskDone = i === 0 ? true : stage.tasks[i - 1].done;
                const taskLocked = status === "locked" || !prevTaskDone;
                return (
                  <TaskItem key={task.id} task={task} index={i} locked={taskLocked}
                    color={ribaStage.color}
                    onToggle={() => toggleTask(task.id)}
                    onDelete={() => deleteTask(task.id)}
                    onEdit={text => editTask(task.id, text)}
                  />
                );
              })}
            </div>
            <div style={T.addTaskRow}>
              <input style={T.addTaskInput} placeholder="Add task…" value={newTask}
                onChange={e => setNewTask(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addTask()} />
              <button style={{ ...T.addTaskBtn, background: ribaStage.color }} onClick={addTask}>+</button>
            </div>
          </div>

          {/* Stage notes */}
          <NotesBlock notes={stage.notes} color={ribaStage.color} onSave={saveNote} />
        </div>

        {/* Right col — comments + summary */}
        <RightPanel
          wide={wide}
          project={project}
          ribaStage={ribaStage}
          comment={comment}
          setComment={setComment}
          postComment={postComment}
          commentsRef={commentsRef}
          trySelectStage={trySelectStage}
          stageProgress={stageProgress}
        />
      </div>
    </div>
  );
}

// ─── Right panel (log + summary) — collapsible on mobile ─────────────────────

function RightPanel({ wide, project, ribaStage, comment, setComment, postComment, commentsRef, trySelectStage, stageProgress }) {
  const [logOpen, setLogOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const logContent = (
    <>
      <div style={T.commentsWrap} ref={commentsRef}>
        {(project.comments || []).length === 0 && (
          <div style={{ color: "#AAA49E", fontSize: 13, padding: "10px 0" }}>No entries yet.</div>
        )}
        {(project.comments || []).map(c => (
          <div key={c.id} style={T.commentItem}>
            <div style={T.commentMeta}>
              <span style={{ ...T.commentStageTag, background: STAGES[c.stage]?.color + "28", color: STAGES[c.stage]?.color }}>
                {STAGES[c.stage]?.code}
              </span>
              <span style={T.commentTime}>{fmtTime(c.ts)}</span>
            </div>
            <div style={T.commentText}>{c.text}</div>
          </div>
        ))}
      </div>
      <div style={T.commentInputWrap}>
        <textarea style={T.commentInput} rows={2} placeholder="Add to project log…"
          value={comment} onChange={e => setComment(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); postComment(); }}}
        />
        <button style={{ ...T.commentPost, background: ribaStage.color }} onClick={postComment}>Post</button>
      </div>
      <div style={{ color: "#AAA49E", fontSize: 11, marginTop: 5 }}>Enter to post · Shift+Enter for new line</div>
    </>
  );

  const summaryContent = (
    <div style={{ marginTop: wide ? 0 : 4 }}>
      {STAGES.map(s => {
        const prog = stageProgress(project, s.id);
        return (
          <div key={s.id} style={{ ...T.summaryRow, cursor: "pointer" }} onClick={() => trySelectStage(s.id)}>
            <span style={{ ...T.summaryCode, color: s.color }}>{s.code}</span>
            <div style={T.summaryTrack}>
              <div style={{ ...T.summaryFill, width: `${prog}%`, background: s.color }} />
            </div>
            <span style={{ ...T.summaryPct, color: prog === 100 ? s.color : "#8A8278" }}>{prog}%</span>
            {project.currentStage === s.id && <span style={{ ...T.summaryCurrentDot, background: s.color }} />}
          </div>
        );
      })}
    </div>
  );

  if (wide) {
    return (
      <div style={{ ...T.rightCol, width: 300, flexShrink: 0, overflowY: "auto" }}>
        <div style={T.sectionLabel}>Project log</div>
        {logContent}
        <div style={{ ...T.summaryBox }}>
          <div style={T.sectionLabel}>All stages</div>
          {summaryContent}
        </div>
      </div>
    );
  }

  // Mobile: accordion sections
  return (
    <div style={{ ...T.rightCol, borderTop: "1px solid #DDD8CF" }}>
      {/* Log accordion */}
      <button style={T.accordionToggle} onClick={() => setLogOpen(o => !o)}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>
          Project log {project.comments?.length > 0 && <span style={{ color: "#8A8278", fontWeight: 400 }}>({project.comments.length})</span>}
        </span>
        <span style={{ color: "#8A8278", fontSize: 13 }}>{logOpen ? "▲" : "▼"}</span>
      </button>
      {logOpen && <div style={{ paddingBottom: 16 }}>{logContent}</div>}

      {/* Summary accordion */}
      <button style={{ ...T.accordionToggle, borderTop: "1px solid #DDD8CF" }} onClick={() => setSummaryOpen(o => !o)}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>All stages</span>
        <span style={{ color: "#8A8278", fontSize: 13 }}>{summaryOpen ? "▲" : "▼"}</span>
      </button>
      {summaryOpen && <div style={{ paddingBottom: 16 }}>{summaryContent}</div>}
    </div>
  );
}



function NotesBlock({ notes, color, onSave }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(notes);
  useEffect(() => setVal(notes), [notes]);
  return (
    <div style={T.notesWrap}>
      <div style={T.sectionLabel}>Stage notes</div>
      {editing ? (
        <>
          <textarea style={T.notesArea} rows={4} value={val} onChange={e => setVal(e.target.value)} />
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
            <button style={{ ...T.notesSave, background: color }} onClick={() => { onSave(val); setEditing(false); }}>Save</button>
            <button style={T.notesCancel} onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </>
      ) : (
        <div style={T.notesDisplay} onClick={() => setEditing(true)}>
          {notes || <span style={{ opacity: 0.3 }}>Click to add notes for this stage…</span>}
        </div>
      )}
    </div>
  );
}

// ─── Dashboard card ───────────────────────────────────────────────────────────

function ProjectCard({ project, onClick, onDelete }) {
  const curr = STAGES[project.currentStage];
  const prog = overallProgress(project);
  const stageProg = stageProgress(project, project.currentStage);

  return (
    <div style={T.card} onClick={onClick}>
      <div style={{ ...T.cardStrip, background: curr.color }} />
      <div style={T.cardBody}>
        <div style={T.cardTop}>
          <span style={T.cardType}>{project.type}</span>
          <button style={T.cardDel} onClick={e => { e.stopPropagation(); onDelete(project.id); }}>✕</button>
        </div>
        <div style={T.cardName}>{project.name}</div>
        <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
          {project.flags?.tier && <span style={T.metaTag}>{project.flags.tier}</span>}
          {project.flags?.planning && <span style={{ ...T.metaTag, background: "#FEF3E2", color: "#B8763A", borderColor: "#F0C070" }}>Planning</span>}
          {project.flags?.landlord_licence && <span style={{ ...T.metaTag, background: "#F0F4FF", color: "#5A7AC4", borderColor: "#B0C4F0" }}>Landlord Licence</span>}
        </div>
        <div style={T.miniPipe}>
          {STAGES.map((s, i) => {
            const sp = stageProgress(project, s.id);
            const isCurr = s.id === project.currentStage;
            return (
              <div key={s.id} style={{ display: "flex", alignItems: "center", flex: i < 7 ? "none" : "none" }}>
                <div style={{
                  width: isCurr ? 28 : 22, height: isCurr ? 28 : 22, borderRadius: "50%",
                  background: sp === 100 ? s.color : isCurr ? s.color + "25" : "#E8E3DC",
                  border: isCurr ? `2px solid ${s.color}` : "2px solid #DDD8CF",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 8, fontWeight: 800, color: sp === 100 ? "#fff" : isCurr ? s.color : "#999",
                  flexShrink: 0, transition: "all 0.2s", fontFamily: "monospace",
                }}>
                  {sp === 100 ? "✓" : s.label}
                </div>
                {i < 7 && <div style={{ width: 8, height: 2, background: sp === 100 ? s.color : "#DDD8CF", flexShrink: 0 }} />}
              </div>
            );
          })}
        </div>

        <div style={T.cardCurrLabel}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: curr.color, flexShrink: 0 }} />
          {curr.code} — {curr.name}
        </div>

        <div style={T.cardProgRow}>
          <div style={{ flex: 1 }}>
            <div style={T.progTrackSm}><div style={{ ...T.progFillSm, width: `${stageProg}%`, background: curr.color }} /></div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, marginTop: 4, opacity: 0.5 }}>
              <span>Stage progress</span><span style={{ color: curr.color, opacity: 1 }}>{stageProg}%</span>
            </div>
          </div>
          <div style={T.cardOverall}>
            <div style={{ fontSize: 18, fontWeight: 800, color: curr.color }}>{prog}%</div>
            <div style={{ fontSize: 9, opacity: 0.4, letterSpacing: 1 }}>OVERALL</div>
          </div>
        </div>

        {project.comments?.length > 0 && (
          <div style={T.cardCommentHint}>💬 {project.comments.length} log {project.comments.length === 1 ? "entry" : "entries"}</div>
        )}
      </div>
    </div>
  );
}

// ─── New project modal ────────────────────────────────────────────────────────

function NewProjectModal({ onClose, onCreate }) {
  const [name, setName] = useState("");
  const [type, setType] = useState(PROJECT_TYPES[0]);
  const [stage, setStage] = useState(0);
  const [tier, setTier] = useState("Standard");
  const [planning, setPlanning] = useState(false);
  const [landlord, setLandlord] = useState(false);

  function create() {
    if (!name.trim()) return;
    onCreate(makeProject(name.trim(), type, stage, { planning, landlord_licence: landlord, tier }));
    onClose();
  }

  return (
    <div style={T.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ ...T.modal, maxWidth: 440 }}>
        <div style={T.modalHead}>
          <div style={T.modalTitle}>New Project</div>
          <button style={T.closeBtn} onClick={onClose}>✕</button>
        </div>
        <div style={{ padding: "22px 26px", display: "flex", flexDirection: "column", gap: 14 }}>
          <div><label style={T.label}>Project / unit name</label>
            <input style={T.inp} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Unit 12 — Lakeside" /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><label style={T.label}>Shopfit type</label>
              <select style={T.inp} value={type} onChange={e => setType(e.target.value)}>
                {PROJECT_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
            <div><label style={T.label}>Store tier</label>
              <select style={T.inp} value={tier} onChange={e => setTier(e.target.value)}>
                {["Outlet","Standard","Affluent"].map(t => <option key={t}>{t}</option>)}</select></div>
          </div>
          <div><label style={T.label}>Starting stage</label>
            <select style={T.inp} value={stage} onChange={e => setStage(Number(e.target.value))}>
              {STAGES.map(s => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}</select></div>

          <div style={T.flagSection}>
            <div style={T.flagLabel}>Conditional tasks</div>
            <div style={T.flagRow}>
              <label style={T.flagItem}>
                <input type="checkbox" checked={planning} onChange={e => setPlanning(e.target.checked)} style={{ accentColor: "#B8763A" }} />
                <span>Planning / LBC / Advertisement consent required</span>
              </label>
            </div>
            <div style={T.flagRow}>
              <label style={T.flagItem}>
                <input type="checkbox" checked={landlord} onChange={e => setLandlord(e.target.checked)} style={{ accentColor: "#B8763A" }} />
                <span>Landlord licence to alter required</span>
              </label>
            </div>
          </div>

          <button style={T.createBtn} onClick={create}>Create project</button>
        </div>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

const STORAGE_KEY = "surveyoros_projects_v1";

export default function App() {
  const [projects, setProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : SAMPLES;
    } catch {
      return SAMPLES;
    }
  });
  const [openProject, setOpenProject] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // storage full or unavailable — fail silently
    }
  }, [projects]);

  function updateProject(updated) {
    setProjects(ps => ps.map(p => p.id === updated.id ? updated : p));
    if (openProject?.id === updated.id) setOpenProject(updated);
  }
  function deleteProject(id) {
    setProjects(ps => ps.filter(p => p.id !== id));
    if (openProject?.id === id) setOpenProject(null);
  }
  function addProject(p) { setProjects(ps => [...ps, p]); }

  if (openProject) {
    return <Roadmap project={openProject} onUpdate={updateProject} onBack={() => setOpenProject(null)} />;
  }

  const visible = filter === "All" ? projects : projects.filter(p => p.type === filter);

  return (
    <div style={T.app}>
      <div style={T.header}>
        <div>
          <div style={T.logo}>SURVEYOR<span style={{ color: "#C4955A" }}>OS</span></div>
          <div style={T.subhead}>RIBA PROJECT MANAGER</div>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div style={T.statPill}>{projects.length} projects</div>
          <div style={T.statPill}>{projects.filter(p => p.currentStage >= 5).length} on site</div>
          <button style={T.newBtn} onClick={() => setShowNew(true)}>+ New project</button>
        </div>
      </div>

      <div style={T.filterRow}>
        {["All", ...PROJECT_TYPES].map(f => (
          <button key={f} style={{ ...T.filterTab, borderBottom: filter === f ? "2px solid #C4955A" : "2px solid transparent", color: filter === f ? "#C4955A" : "#666" }}
            onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>

      <div style={T.grid}>
        {visible.map(p => (
          <ProjectCard key={p.id} project={p} onClick={() => setOpenProject(p)} onDelete={deleteProject} />
        ))}
        {!visible.length && <div style={T.empty}>No projects — add one above</div>}
      </div>

      {showNew && <NewProjectModal onClose={() => setShowNew(false)} onCreate={addProject} />}
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

// Palette: warm slate — like a well-worn site drawing
// bg: #F2EFE9  surface: #FAFAF7  border: #DDD8CF  text: #2C2825  muted: #8A8278

const T = {
  app: { minHeight: "100vh", background: "#F2EFE9", color: "#2C2825", fontFamily: "Georgia, 'Times New Roman', serif", paddingBottom: 60 },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "26px 20px 18px", borderBottom: "1px solid #DDD8CF", flexWrap: "wrap", gap: 12 },
  logo: { fontSize: 22, fontWeight: 700, letterSpacing: 5, color: "#2C2825" },
  subhead: { fontSize: 10, color: "#8A8278", letterSpacing: 3, marginTop: 3, fontFamily: "monospace" },
  statPill: { background: "#FAFAF7", border: "1px solid #DDD8CF", borderRadius: 20, padding: "5px 14px", fontSize: 12, color: "#8A8278" },
  newBtn: { background: "#B8763A", color: "#fff", border: "none", borderRadius: 6, padding: "9px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 0.5 },
  filterRow: { display: "flex", gap: 0, padding: "10px 20px 0", borderBottom: "1px solid #DDD8CF", overflowX: "auto" },
  filterTab: { background: "none", border: "none", padding: "8px 16px", fontSize: 12, cursor: "pointer", fontFamily: "Georgia, serif", letterSpacing: 0.5, transition: "all 0.15s", whiteSpace: "nowrap", color: "#8A8278" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 16, padding: "24px 20px" },
  empty: { gridColumn: "1/-1", textAlign: "center", color: "#8A8278", padding: 60, fontSize: 14 },

  // Card
  card: { background: "#FAFAF7", border: "1px solid #DDD8CF", borderRadius: 10, overflow: "hidden", cursor: "pointer", transition: "box-shadow 0.15s, transform 0.15s" },
  cardStrip: { height: 4 },
  cardBody: { padding: "16px 18px" },
  cardTop: { display: "flex", justifyContent: "space-between", marginBottom: 6 },
  cardType: { fontSize: 10, letterSpacing: 2, color: "#8A8278", textTransform: "uppercase", fontFamily: "monospace" },
  cardDel: { background: "none", border: "none", color: "#BDB8B0", cursor: "pointer", fontSize: 11 },
  cardName: { fontSize: 17, fontWeight: 700, marginBottom: 14, lineHeight: 1.3, color: "#2C2825" },
  miniPipe: { display: "flex", alignItems: "center", marginBottom: 12, flexWrap: "nowrap", overflow: "hidden" },
  cardCurrLabel: { display: "flex", alignItems: "center", gap: 7, fontSize: 11, color: "#8A8278", marginBottom: 10 },
  cardProgRow: { display: "flex", gap: 16, alignItems: "flex-start" },
  progTrackSm: { height: 3, background: "#E8E3DC", borderRadius: 3, overflow: "hidden" },
  progFillSm: { height: "100%", borderRadius: 3, transition: "width 0.3s" },
  cardOverall: { textAlign: "right", flexShrink: 0 },
  cardCommentHint: { marginTop: 10, fontSize: 11, color: "#8A8278" },

  // Roadmap
  rmRoot: { minHeight: "100vh", background: "#F2EFE9", color: "#2C2825", fontFamily: "Georgia, serif" },
  rmTopBar: { display: "flex", alignItems: "center", gap: 12, padding: "16px 20px", borderBottom: "1px solid #DDD8CF", flexWrap: "wrap" },
  backBtn: { background: "none", border: "1px solid #DDD8CF", color: "#8A8278", borderRadius: 6, padding: "6px 14px", fontSize: 12, cursor: "pointer", fontFamily: "Georgia, serif" },
  rmProjectTitle: { fontSize: 17, fontWeight: 700, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  rmTypeBadge: { fontSize: 10, letterSpacing: 2, color: "#8A8278", textTransform: "uppercase", fontFamily: "monospace" },

  pipelineWrap: { padding: "20px 20px 0", borderBottom: "1px solid #DDD8CF", paddingBottom: 16 },
  pipelineScroll: { display: "flex", alignItems: "flex-start", overflowX: "auto", paddingBottom: 8, gap: 0 },
  pipeNode: { width: 50, height: 50, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", transition: "all 0.2s", flexShrink: 0 },
  pipeLabel: { fontSize: 10, letterSpacing: 0.5, fontFamily: "monospace", transition: "color 0.2s", textAlign: "center", maxWidth: 60 },
  pipeCurrDot: { width: 6, height: 6, borderRadius: "50%", marginTop: 2 },
  pipeConnector: { width: 28, height: 3, borderRadius: 2, marginTop: -18, flexShrink: 0, transition: "background 0.3s" },

  warnBanner: { display: "flex", alignItems: "center", gap: 10, background: "#FEF3E2", border: "1px solid #F0C070", borderRadius: 8, padding: "10px 14px", marginTop: 12, fontSize: 13, flexWrap: "wrap" },
  warnYes: { background: "#B8763A", color: "#fff", border: "none", borderRadius: 5, padding: "5px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" },
  warnNo: { background: "none", border: "1px solid #DDD8CF", color: "#8A8278", borderRadius: 5, padding: "5px 14px", fontSize: 12, cursor: "pointer" },

  // On mobile: single column stack. On wider screens: side by side.
  stageDetail: { display: "flex", flexDirection: "column" },
  leftCol: { padding: "20px 20px", borderBottom: "1px solid #DDD8CF" },
  rightCol: { padding: "20px 20px", display: "flex", flexDirection: "column", background: "#EDEAE4" },

  stageHeader: { display: "flex", alignItems: "center", gap: 12, marginBottom: 14, flexWrap: "wrap" },
  stageColorBar: { width: 4, height: 40, borderRadius: 4, flexShrink: 0 },
  stageCode: { fontSize: 15, fontWeight: 700, color: "#2C2825" },
  stageSub: { fontSize: 12, color: "#8A8278", marginTop: 3 },
  warnedTag: { color: "#B8763A" },
  advanceBtn: { marginLeft: "auto", border: "none", borderRadius: 6, padding: "7px 16px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: "#fff" },
  setCurrentBtn: { marginLeft: "auto", background: "none", border: "1px solid", borderRadius: 6, padding: "6px 14px", fontSize: 11, cursor: "pointer" },

  progTrack: { height: 4, background: "#E8E3DC", borderRadius: 4, overflow: "hidden", marginBottom: 20 },
  progFill: { height: "100%", borderRadius: 4, transition: "width 0.3s" },

  sectionLabel: { fontSize: 10, letterSpacing: 2, color: "#8A8278", textTransform: "uppercase", fontFamily: "monospace", marginBottom: 10 },
  taskSection: { marginBottom: 24 },
  taskItem: { display: "flex", alignItems: "center", gap: 10, padding: "9px 12px 9px 10px", background: "#F7F4EF", border: "1px solid #E8E3DC", borderRadius: 7, transition: "opacity 0.2s" },
  taskCheck: { width: 22, height: 22, borderRadius: 5, border: "2px solid", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.15s" },
  checkmark: { fontSize: 12, color: "#fff", fontWeight: 700 },
  taskLabel: { flex: 1, fontSize: 13, lineHeight: 1.4, transition: "all 0.2s", color: "#2C2825" },
  taskEditInput: { flex: 1, background: "#fff", border: "1px solid #DDD8CF", borderRadius: 5, padding: "3px 8px", color: "#2C2825", fontSize: 13, fontFamily: "Georgia, serif", outline: "none" },
  taskDel: { background: "none", border: "none", color: "#BDB8B0", cursor: "pointer", fontSize: 11, padding: 0, flexShrink: 0 },
  addTaskRow: { display: "flex", gap: 8, marginTop: 10 },
  addTaskInput: { flex: 1, background: "#fff", border: "1px solid #DDD8CF", borderRadius: 7, padding: "8px 12px", color: "#2C2825", fontSize: 13, fontFamily: "Georgia, serif", outline: "none" },
  addTaskBtn: { border: "none", borderRadius: 7, padding: "8px 16px", fontSize: 18, cursor: "pointer", color: "#fff", fontWeight: 700 },

  notesWrap: { borderTop: "1px solid #DDD8CF", paddingTop: 18 },
  notesArea: { width: "100%", background: "#fff", border: "1px solid #DDD8CF", borderRadius: 7, padding: "10px 12px", color: "#2C2825", fontSize: 13, fontFamily: "Georgia, serif", resize: "vertical", outline: "none", boxSizing: "border-box" },
  notesDisplay: { fontSize: 13, lineHeight: 1.7, cursor: "pointer", padding: "10px 12px", background: "#F7F4EF", border: "1px solid #E8E3DC", borderRadius: 7, minHeight: 48, whiteSpace: "pre-wrap", color: "#2C2825" },
  notesSave: { border: "none", borderRadius: 6, padding: "6px 16px", fontSize: 12, cursor: "pointer", color: "#fff", fontWeight: 700 },
  notesCancel: { background: "none", border: "1px solid #DDD8CF", borderRadius: 6, padding: "6px 16px", fontSize: 12, cursor: "pointer", color: "#8A8278" },

  commentsWrap: { overflowY: "auto", marginBottom: 12, display: "flex", flexDirection: "column", gap: 8, maxHeight: 220 },
  commentItem: { background: "#F7F4EF", border: "1px solid #E8E3DC", borderRadius: 8, padding: "10px 12px" },
  commentMeta: { display: "flex", alignItems: "center", gap: 8, marginBottom: 5 },
  commentStageTag: { fontSize: 10, fontFamily: "monospace", letterSpacing: 1, borderRadius: 4, padding: "2px 7px" },
  commentTime: { fontSize: 10, color: "#8A8278", fontFamily: "monospace" },
  commentText: { fontSize: 13, lineHeight: 1.6, color: "#2C2825" },
  commentInputWrap: { display: "flex", gap: 8, alignItems: "flex-end" },
  commentInput: { flex: 1, background: "#fff", border: "1px solid #DDD8CF", borderRadius: 7, padding: "8px 12px", color: "#2C2825", fontSize: 13, fontFamily: "Georgia, serif", resize: "none", outline: "none" },
  commentPost: { border: "none", borderRadius: 7, padding: "8px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: "#fff", whiteSpace: "nowrap" },

  summaryBox: { marginTop: 20, borderTop: "1px solid #DDD8CF", paddingTop: 16 },
  summaryRow: { display: "flex", alignItems: "center", gap: 10, marginBottom: 7 },
  summaryCode: { fontSize: 10, fontFamily: "monospace", fontWeight: 700, width: 24, flexShrink: 0 },
  summaryTrack: { flex: 1, height: 3, background: "#E8E3DC", borderRadius: 3, overflow: "hidden" },
  summaryFill: { height: "100%", borderRadius: 3, transition: "width 0.3s" },
  summaryPct: { fontSize: 10, fontFamily: "monospace", width: 28, textAlign: "right", flexShrink: 0, color: "#8A8278" },
  summaryCurrentDot: { width: 6, height: 6, borderRadius: "50%", flexShrink: 0 },

  metaTag: { fontSize: 10, letterSpacing: 1, padding: "2px 8px", borderRadius: 4, border: "1px solid #DDD8CF", background: "#F7F4EF", color: "#8A8278", fontFamily: "monospace", whiteSpace: "nowrap" },
  flagSection: { background: "#F7F4EF", border: "1px solid #E8E3DC", borderRadius: 8, padding: "12px 14px" },
  flagLabel: { fontSize: 10, letterSpacing: 2, color: "#8A8278", textTransform: "uppercase", fontFamily: "monospace", marginBottom: 10 },
  flagRow: { marginBottom: 6 },
  flagItem: { display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#2C2825", cursor: "pointer" },

  accordionToggle: { display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", background: "none", border: "none", padding: "14px 0", cursor: "pointer", color: "#2C2825", fontFamily: "Georgia, serif", textAlign: "left" },

  overlay: { position: "fixed", inset: 0, background: "rgba(44,40,37,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20 },
  modal: { background: "#FAFAF7", border: "1px solid #DDD8CF", borderRadius: 12, width: "100%", overflow: "hidden" },
  modalHead: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 24px 16px", borderBottom: "1px solid #DDD8CF" },
  modalTitle: { fontSize: 18, fontWeight: 700, color: "#2C2825" },
  closeBtn: { background: "none", border: "1px solid #DDD8CF", color: "#8A8278", cursor: "pointer", borderRadius: 6, padding: "4px 10px", fontSize: 12 },
  label: { display: "block", fontSize: 10, letterSpacing: 1.5, color: "#8A8278", textTransform: "uppercase", fontFamily: "monospace", marginBottom: 6 },
  inp: { width: "100%", background: "#fff", border: "1px solid #DDD8CF", borderRadius: 7, padding: "10px 14px", color: "#2C2825", fontSize: 14, fontFamily: "Georgia, serif", outline: "none", boxSizing: "border-box" },
  createBtn: { background: "#B8763A", color: "#fff", border: "none", borderRadius: 8, padding: "12px", fontSize: 14, fontWeight: 700, cursor: "pointer", width: "100%", marginTop: 4 },
};
