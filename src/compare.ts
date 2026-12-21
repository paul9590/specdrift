import Papa from "papaparse";
import { parseDocument } from "yaml";
export const levels = ["Breaking", "Risky", "Safe"] as const;
export type Change = {
  level: (typeof levels)[number];
  path: string;
  reason: string;
  before?: unknown;
  after?: unknown;
};
export function read(s: string, format: string) {
  if (!s.trim()) throw Error("Enter a document.");
  if (s.length > 250000) throw Error("Limit each input to 250,000 characters.");
  if (format === "CSV") {
    const { data, errors } = Papa.parse<string[]>(s.replace(/^\uFEFF/, ""), {
      delimiter: ",",
      skipEmptyLines: "greedy",
    });
    if (errors.length) throw Error("Check CSV quoting.");
    const [header, ...rows] = data;
    if (
      !header ||
      header.length < 2 ||
      header.some((h) => !h.trim()) ||
      new Set(header).size !== header.length
    )
      throw Error("Use unique CSV headers and at least two columns.");
    const seen = new Set();
    return Object.fromEntries(
      rows.map(([key, ...cells]) => {
        if (!key.trim() || seen.has(key) || cells.length !== header.length - 1)
          throw Error("Check row width and unique first-column IDs.");
        seen.add(key);
        return [
          key,
          Object.fromEntries(
            cells.map((v, i) => [
              header[i + 1],
              /^-?(0|[1-9]\d*)(\.\d+)?$/.test(v) && Number.isFinite(+v)
                ? Number(v)
                : v,
            ]),
          ),
        ];
      }),
    );
  }
  if (format === "JSON") JSON.parse(s);
  const doc = parseDocument(s, {
    schema: format === "JSON" ? "json" : "core",
    prettyErrors: false,
  });
  if (doc.errors.length || doc.warnings.length)
    throw Error("Check document syntax and duplicate keys.");
  const value =
    format === "JSON" ? JSON.parse(s) : doc.toJS({ maxAliasCount: 0 });
  if (!value || typeof value !== "object")
    throw Error("Use an object or array.");
  return value;
}
const kind = (x: unknown) =>
  x === null ? "null" : Array.isArray(x) ? "array" : typeof x;
const tokens = (s: string) =>
  s
    .match(/\{\{[\w.]+\}\}|\$\{[\w.]+\}|\{[\w.]+\}|%(?:\d+\$)?[sdf]/g)
    ?.sort()
    .join("|");
export function compare(a: unknown, b: unknown) {
  const out: Change[] = [];
  let visits = 0;
  function walk(x: any, y: any, parts: string[]) {
    if (parts.length > 80 || ++visits > 20000 || out.length >= 1000)
      throw Error("Compare a smaller section.");
    const key = parts.at(-1) ?? "";
    const path =
      parts
        .map((k) => k.replaceAll("~", "~0").replaceAll("/", "~1"))
        .join("/") || "(root)";
    function add(i: number, reason: string, before = x, after = y) {
      out.push({ level: levels[i], path, reason, before, after });
    }
    if (x === y) return;
    if (
      key === "required" &&
      Array.isArray(y) &&
      (x === undefined || Array.isArray(x))
    ) {
      const added = y.filter((k) => !x?.includes(k));
      if (added.length) add(0, "New requirement");
      else if (x?.some((k: string) => !y.includes(k)))
        add(1, "Requirement removed");
      return;
    }
    if (key === "enum" && Array.isArray(y)) {
      if (!Array.isArray(x) || x.some((k) => !y.includes(k)))
        add(0, "Enum narrowed");
      else if (y.some((k) => !x.includes(k))) add(1, "Enum expanded");
      return;
    }
    if (x === undefined)
      return add(
        [
          "pattern",
          "maxLength",
          "minimum",
          "maximum",
          "minLength",
          "additionalProperties",
          "type",
        ].includes(key) && parts.at(-2) !== "properties"
          ? 1
          : 2,
        "Field added",
      );
    if (y === undefined) return add(0, "Field removed");
    if (kind(x) !== kind(y)) return add(0, "Type changed");
    if (typeof x === "object") {
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)]))
        walk(
          Object.hasOwn(x, k) ? x[k] : undefined,
          Object.hasOwn(y, k) ? y[k] : undefined,
          [...parts, k],
        );
      return;
    }
    if (key === "type") return add(0, "Type changed");
    if (typeof x === "string" && tokens(x) !== tokens(y))
      return add(0, "Placeholder mismatch");
    if (
      /price|cost|rate|amount/i.test(key) &&
      typeof x === "number" &&
      Math.abs(y - x) >= Math.abs(x) * 0.2
    )
      return add(1, "Price shift ≥20%");
    add(1, "Value changed");
  }
  walk(a, b, []);
  return out.sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level));
}
export const checks = [
  "Verify affected consumers",
  "Review changed values",
  "Run regression tests",
  "Confirm rollback plan",
];
export function report(changes: Change[], done: boolean[], format: string) {
  const code = (v: unknown) =>
    v === undefined
      ? "—"
      : "\u0060" +
        JSON.stringify(v)
          .replaceAll("\u0060", "\\u0060")
          .replaceAll("<", "\\u003c") +
        "\u0060";
  return [
    "## SpecDrift · Release review",
    format + " · " + changes.length + " changes",
    "",
    ...changes.map(
      (c) =>
        "- **" +
        c.level +
        "** " +
        code(c.path) +
        " — " +
        c.reason +
        ": " +
        code(c.before) +
        " → " +
        code(c.after),
    ),
    "",
    "### Checklist",
    ...checks.map((c, i) => "- [" + (done[i] ? "x" : " ") + "] " + c),
  ].join("\n");
}
