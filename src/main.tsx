import { useState, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  GitCompareArrows,
  ShieldCheck,
  Braces,
  Languages,
  Table2,
  Upload,
  Copy,
  Download,
  Search,
  ArrowRight,
  ListChecks,
  FileJson,
  ArrowDownToLine,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import {
  read,
  compare,
  checks,
  levels,
  report,
  type Change,
} from "./compare.ts";
const examples = [
  [
    "API schema",
    "JSON",
    `{
  "type": "object",
  "properties": {
    "id": { "type": "integer" },
    "email": { "type": "string" },
    "plan": { "enum": ["pro", "basic"] }
  },
  "required": ["id"]
}`,
    `{
  "type": "object",
  "properties": {
    "id": { "type": "string" },
    "plan": { "enum": ["pro"] },
    "region": { "type": "string" }
  },
  "required": ["id", "plan"]
}`,
  ],
  [
    "Translations",
    "JSON",
    `{
  "welcome": "Bonjour {name}",
  "receipt": "Reçu",
  "save": "Sauvegarder"
}`,
    `{
  "welcome": "Bonjour {user}",
  "save": "Enregistrer",
  "cancel": "Annuler"
}`,
  ],
  [
    "Pricing",
    "CSV",
    `sku,price,limit
starter,9,100
team,29,500
legacy,15,200
scale,89,1000`,
    `sku,price,limit
starter,9,100
team,49,unlimited
scale,89,1000
studio,69,800`,
  ],
];
const fresh = () => checks.map(() => false);
function App() {
  const [preset, setPreset] = useState(0),
    [format, setFormat] = useState("JSON"),
    [pair, setPair] = useState(examples[0].slice(2)),
    [done, setDone] = useState(fresh),
    [filter, setFilter] = useState("All"),
    [q, search] = useState(""),
    [msg, say] = useState("");
  function reset(p = -1) {
    setPreset(p);
    setDone(fresh());
    setFilter("All");
    search("");
    say("");
  }
  function edit(i: number, s: string) {
    reset();
    setPair((old) => old.map((t, j) => (i === j ? s : t)));
  }
  const { changes, error } = useMemo(() => {
    let side = "Baseline";
    try {
      const a = read(pair[0], format);
      side = "Candidate";
      const b = read(pair[1], format);
      side = "Comparison";
      return { changes: compare(a, b), error: "" };
    } catch (e) {
      return {
        changes: [] as Change[],
        error:
          side + " · " + (e instanceof Error ? e.message : "Invalid input"),
      };
    }
  }, [pair, format]);
  const visible = changes.filter(
    (c) =>
      (filter === "All" || filter === c.level) &&
      JSON.stringify(c).toLowerCase().includes(q.toLowerCase()),
  );
  const md = () => report(changes, done, format);
  function save(json: boolean) {
    const content = json
      ? JSON.stringify(
          {
            generated: new Date(),
            format,
            changes,
            checklist: checks.map((task, i) => ({ task, done: done[i] })),
          },
          null,
          2,
        )
      : md();
    const a = document.createElement("a");
    a.download = json ? "specdrift.json" : "specdrift.md";
    a.href = URL.createObjectURL(
      new Blob([content], {
        type: json ? "application/json" : "text/markdown",
      }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    say("Saved " + a.download);
  }
  const count = done.filter(Boolean).length;
  return (
    <>
      <header>
        <nav>
          <b>
            <i>
              <GitCompareArrows />
            </i>
            SpecDrift
          </b>
          <span>
            <ShieldCheck /> Local processing
          </span>
        </nav>
      </header>
      <main>
        <div className="title">
          <h1>Release review</h1>
          <div className="presets">
            {examples.map(([name, f, a, b], i) => {
              const Icon = [Braces, Languages, Table2][i];
              return (
                <button
                  key={name}
                  aria-pressed={preset === i}
                  onClick={() => {
                    reset(i);
                    setFormat(f);
                    setPair([a, b]);
                  }}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </div>
        </div>
        <div className="layout">
          <section>
            <div className="inputs">
              <div className="bar">
                <strong>Compare versions</strong>
                <select
                  aria-label="Format"
                  value={format}
                  onChange={(e) => {
                    reset();
                    setFormat(e.target.value);
                  }}
                >
                  {["JSON", "YAML", "CSV"].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="pair">
                {["Baseline", "Candidate"].map((name, i) => (
                  <div className="panel" key={name}>
                    <div className="panelHead">
                      <b>
                        <em />
                        {name}
                      </b>
                      <label>
                        <Upload /> Upload
                        <input
                          type="file"
                          aria-label={"Upload " + name}
                          accept=".json,.yaml,.yml,.csv"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (!file) return;
                            if (file.size > 1000000)
                              return say("File exceeds 1 MB.");
                            try {
                              const content = await file.text();
                              edit(i, content);
                              setFormat(
                                /\.csv$/i.test(file.name)
                                  ? "CSV"
                                  : /\.ya?ml$/i.test(file.name)
                                    ? "YAML"
                                    : "JSON",
                              );
                            } catch {
                              say("File could not be read.");
                            }
                          }}
                        />
                      </label>
                    </div>
                    <textarea
                      spellCheck={false}
                      aria-label={name}
                      value={pair[i]}
                      onChange={(e) => edit(i, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
            {error ? (
              <p role="alert">{error}</p>
            ) : (
              <article>
                <div className="tools">
                  <div className="filters">
                    {["All", ...levels].map((l, i) => (
                      <button
                        className={"l" + i}
                        aria-pressed={filter === l}
                        key={l}
                        onClick={() => setFilter(l)}
                      >
                        {l}{" "}
                        <b>
                          {i
                            ? changes.filter((c) => c.level === l).length
                            : changes.length}
                        </b>
                      </button>
                    ))}
                  </div>
                  <label className="search">
                    <Search />
                    <input
                      type="search"
                      placeholder="Search changes"
                      value={q}
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                </div>
                <div className="row head">
                  <span>Severity</span>
                  <span>Field / Rule</span>
                  <span>Baseline → Candidate</span>
                </div>
                {visible.map((c, i) => (
                  <div className="row change" key={i}>
                    <strong
                      className={"badge l" + (levels.indexOf(c.level) + 1)}
                    >
                      {c.level}
                    </strong>
                    <div>
                      <code>{c.path}</code>
                      <small>{c.reason}</small>
                    </div>
                    <div className="values">
                      <code>{JSON.stringify(c.before) ?? "—"}</code>
                      <ArrowRight />
                      <code>{JSON.stringify(c.after) ?? "—"}</code>
                    </div>
                  </div>
                ))}
                {!visible.length && (
                  <p>
                    {changes.length
                      ? "No matching changes."
                      : "No changes detected."}
                  </p>
                )}
              </article>
            )}
          </section>
          <aside>
            <article>
              <h2>
                <ListChecks />
                Release checklist
              </h2>
              <div className="meter">
                <div style={{ width: count * 25 + "%" }} />
              </div>
              <small>{count} of 4 complete</small>
              {checks.map((t, i) => (
                <label className="check" key={t}>
                  <input
                    type="checkbox"
                    disabled={!!error}
                    checked={done[i]}
                    onChange={() => {
                      say("");
                      setDone(done.map((d, j) => (i === j ? !d : d)));
                    }}
                  />
                  {t}
                </label>
              ))}
            </article>
            <article>
              <h2>
                <ArrowDownToLine />
                Export report
              </h2>
              <small>Includes all changes and checklist status.</small>
              <button
                className="primary"
                disabled={!!error}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(md());
                    say("Markdown copied");
                  } catch {
                    say("Clipboard unavailable. Download Markdown.");
                  }
                }}
              >
                <Copy />
                Copy PR Markdown
              </button>
              <button disabled={!!error} onClick={() => save(false)}>
                <Download />
                Download Markdown
              </button>
              <button disabled={!!error} onClick={() => save(true)}>
                <FileJson />
                Download JSON audit
              </button>
            </article>
            <small>
              Inputs stay in this tab. Reports include changed values. Review
              before sharing.
            </small>
          </aside>
        </div>
        {msg && (
          <button role="status" onClick={() => say("")}>
            {msg} ×
          </button>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
