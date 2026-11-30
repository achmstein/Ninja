// The front-end plan's measures (docs/frontend-architecture-plan.md, "How we will know"), counted
// from the source. Each count may only move toward its target: `--check` fails when one moves away
// from the numbers in frontend-measures.json, `--write` records the current ones there.
//
//   node src/scripts/frontend-measures.mjs            print the table
//   node src/scripts/frontend-measures.mjs --check    and fail when a count got worse
//   node src/scripts/frontend-measures.mjs --write    and record the counts as the new baseline
//   node src/scripts/frontend-measures.mjs --list     and name the files behind each count
import { createHash } from "node:crypto";
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE = join(SRC, "scripts", "frontend-measures.json");
const WEB_APPS = [
  "admin_web",
  "pos_web",
  "client_web",
  "control_web",
  "kds_web",
  "site_web",
];
const WEB_PACKAGES = [
  "web-packages/web-core",
  "web-packages/ui",
  "web-packages/api",
];
const FLUTTER_APPS = ["client_app", "pos_app", "kds_app", "rider_app"];
const FLUTTER_PACKAGES = [
  ...FLUTTER_APPS,
  "ninja_app_core",
  "ninja_printing",
  "ninja_staff_ui",
  "ninja_models",
];
const MAX_LINES = 400;

const posix = (p) => p.split(sep).join("/");
const rel = (p) => posix(relative(SRC, p));

function walk(dir, keep, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (
      name === "node_modules" ||
      name === "build" ||
      name === "dist" ||
      name.startsWith(".")
    )
      continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, keep, out);
    else if (keep(p)) out.push(p);
  }
  return out;
}

// Hand-written source only: generated clients, route trees and tests are not what the plan counts
const isGenerated = (p) =>
  /[/\\](generated|gen)[/\\]|\.gen\.|\.g\.dart$|\.freezed\.dart$|[/\\]l10n[/\\]/.test(
    p,
  );
const isTest = (p) => /\.test\.tsx?$|\.spec\.tsx?$|_test\.dart$/.test(p);
const webSource = (dir) =>
  walk(
    join(SRC, dir, "src"),
    (p) =>
      /\.tsx?$/.test(p) &&
      !p.endsWith(".d.ts") &&
      !isGenerated(p) &&
      !isTest(p),
  );
const dartSource = (dir) =>
  walk(join(SRC, dir, "lib"), (p) => p.endsWith(".dart") && !isGenerated(p));
const read = (p) => readFileSync(p, "utf8");
const lineCount = (p) =>
  read(p).split("\n").length - (read(p).endsWith("\n") ? 1 : 0);

const web = Object.fromEntries(
  [...WEB_APPS, ...WEB_PACKAGES].map((a) => [a, webSource(a)]),
);
const dart = Object.fromEntries(
  FLUTTER_PACKAGES.map((a) => [a, dartSource(a)]),
);
const webAppFiles = WEB_APPS.flatMap((a) => web[a]);

/** Files with the same content (whitespace aside) in two or more web apps: one count per such file */
function copiedFiles() {
  const byHash = new Map();
  for (const app of WEB_APPS)
    for (const f of web[app]) {
      const text = read(f);
      if (text.split("\n").length < 15) continue; // a re-export or a two-line helper is not a copy worth a package
      // A route has to be declared in each app: one that only mounts a shared component is wiring, not a copy
      if (
        /[/\\]routes[/\\]/.test(f) &&
        text.includes("from '@ninja/") &&
        text.split("\n").length < 30
      )
        continue;
      const h = createHash("sha1")
        .update(text.replace(/\s+/g, ""))
        .digest("hex");
      byHash.set(h, [...(byHash.get(h) ?? []), { app, f }]);
    }
  return [...byHash.values()]
    .filter((g) => new Set(g.map((x) => x.app)).size > 1)
    .map((g) => g.map((x) => rel(x.f)).join(" = "));
}

/** The shared packages' imports in the customer app (the core and ninja_models) */
const coreImports = () =>
  dart.client_app.flatMap((f) =>
    (
      read(f).match(/^import 'package:(ninja_app_core|ninja_models)\//gm) ?? []
    ).map(() => rel(f)),
  );

/** Web files outside an area's api/ folder that call the generated client (types alone do not count) */
const directServer = () =>
  webAppFiles
    .filter((f) => !/[/\\]api[/\\]/.test(f))
    .filter((f) =>
      [
        ...read(f).matchAll(
          /^import (type )?\{([^}]*)\} from '@ninja\/api[^']*'/gm,
        ),
      ].some(
        ([whole, typeOnly, names]) =>
          !typeOnly &&
          // registering the client is setting it up, not calling the server
          !whole.includes("@ninja/api/runtime'") &&
          names
            .split(",")
            .map((n) => n.trim())
            .some((n) => n && !n.startsWith("type ")),
      ),
    )
    .map(rel);

/** Query keys written as array literals instead of coming from the generated key builders */
const handKeys = () =>
  webAppFiles.flatMap((f) =>
    (read(f).match(/queryKey:\s*\[/g) ?? []).map(() => rel(f)),
  );

/** Flutter screens, widgets and dialogs that import a repository themselves */
const uiRepositories = () =>
  FLUTTER_APPS.flatMap((a) => dart[a])
    .filter((f) =>
      /[/\\](presentation|screens|widgets)[/\\]|_(screen|sheet|dialog|page|view)\.dart$/.test(
        f,
      ),
    )
    .filter((f) => /^import '[^']*_repository\.dart'/m.test(read(f)))
    .map(rel);

/** Hand-written files over the lint's line limit, web and Flutter */
const longFiles = () =>
  [...Object.values(web).flat(), ...Object.values(dart).flat()]
    .map((f) => [rel(f), lineCount(f)])
    .filter(([, n]) => n > MAX_LINES)
    .sort((a, b) => b[1] - a[1])
    .map(([f, n]) => `${f} (${n})`);

/** Imports of a feature from code no feature owns: lib/, components/, hooks/, stores/, shared/; core/ on Flutter */
function sharedIntoFeature() {
  const out = [];
  for (const app of WEB_APPS)
    for (const f of web[app]) {
      const inApp = posix(relative(join(SRC, app, "src"), f));
      if (!/^(lib|components|hooks|stores|shared)\//.test(inApp)) continue;
      for (const m of read(f).matchAll(
        /from '(@\/features\/[^']+|(?:\.\.\/)+features\/[^']+)'/g,
      ))
        out.push(`${rel(f)} -> ${m[1]}`);
    }
  for (const app of FLUTTER_APPS)
    for (const f of dart[app]) {
      const inApp = posix(relative(join(SRC, app, "lib"), f));
      if (!inApp.startsWith("core/")) continue;
      for (const m of read(f).matchAll(
        /^import '((?:\.\.\/)+features\/[^']+|package:\w+\/features\/[^']+)'/gm,
      ))
        out.push(`${rel(f)} -> ${m[1]}`);
    }
  return out;
}

const scripts = (a) =>
  JSON.parse(read(join(SRC, a, "package.json"))).scripts ?? {};
const webLint = () => WEB_APPS.filter((a) => scripts(a).lint);
const webTests = () => WEB_APPS.filter((a) => scripts(a).test);
const strictLints = () =>
  FLUTTER_PACKAGES.filter((a) => {
    const p = join(SRC, a, "analysis_options.yaml");
    return existsSync(p) && /analysis_options_strict\.yaml/.test(read(p));
  });

// name, what the plan's table calls it, its target, and whether up is better
const MEASURES = [
  ["copiedFiles", "Files copied between web apps", 0, false, copiedFiles],
  [
    "coreImports",
    "Shared package imports in client_app",
    null,
    true,
    coreImports,
  ],
  [
    "directServer",
    "Web files calling the server directly",
    0,
    false,
    directServer,
  ],
  ["handKeys", "Hand-typed cache keys", 0, false, handKeys],
  [
    "uiRepositories",
    "Flutter UI files calling a repository",
    0,
    false,
    uiRepositories,
  ],
  ["longFiles", `Files over ${MAX_LINES} lines`, 15, false, longFiles],
  [
    "sharedIntoFeature",
    "Imports from shared code into a feature",
    0,
    false,
    sharedIntoFeature,
  ],
  ["webLint", "Web apps with lint", WEB_APPS.length, true, webLint],
  ["webTests", "Web apps with tests", WEB_APPS.length, true, webTests],
  [
    "strictLints",
    "Flutter packages on strict lints",
    FLUTTER_PACKAGES.length,
    true,
    strictLints,
  ],
];

const args = new Set(process.argv.slice(2));
const baseline = existsSync(BASELINE) ? JSON.parse(read(BASELINE)) : {};
const now = {};
const worse = [];
const rows = [];
for (const [key, label, target, upIsBetter, count] of MEASURES) {
  const items = count();
  const n = items.length;
  now[key] = n;
  const was = baseline[key];
  const got =
    was === undefined
      ? ""
      : upIsBetter
        ? n < was
          ? "worse"
          : ""
        : n > was
          ? "worse"
          : "";
  if (got) worse.push(`${label}: ${was} -> ${n}`);
  rows.push([
    label,
    String(n),
    was === undefined ? "-" : String(was),
    target === null ? "all" : String(target),
    got,
  ]);
  if (args.has("--list") && n)
    console.log(`\n${label}:\n  ${items.join("\n  ")}`);
}
const widths = [0, 1, 2, 3, 4].map((i) =>
  Math.max(
    ...[["Measure", "Now", "Baseline", "Target", ""], ...rows].map(
      (r) => r[i].length,
    ),
  ),
);
console.log();
for (const r of [["Measure", "Now", "Baseline", "Target", ""], ...rows])
  console.log(
    r
      .map((c, i) => c.padEnd(widths[i]))
      .join("  ")
      .trimEnd(),
  );

if (args.has("--write")) {
  writeFileSync(BASELINE, JSON.stringify(now, null, 2) + "\n");
  console.log(`\nRecorded in ${rel(BASELINE)}`);
}
if (args.has("--check") && worse.length) {
  console.error(
    `\nThese moved away from the plan's targets:\n  ${worse.join("\n  ")}\nFix them, or if the change is right, record it with --write.`,
  );
  process.exit(1);
}
