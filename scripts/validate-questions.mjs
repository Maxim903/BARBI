#!/usr/bin/env node
/**
 * Validates every JSON file in /data/questions (or files passed as arguments).
 * Usage: npm run validate:questions [-- path/to/file.json]
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const SUBJECTS = new Set([
  "business-law", "dispute-resolution", "contract", "tort", "legal-system", "constitutional-admin", "ethics",
  "property-practice", "wills-estates", "solicitors-accounts", "land-law", "trusts", "criminal-law",
]);
const KEYS = ["A", "B", "C", "D", "E"];

const dir = resolve("data/questions");
const files = process.argv.slice(2).length
  ? process.argv.slice(2).map((f) => resolve(f))
  : walk(dir);

function walk(d) {
  return readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : f.endsWith(".json") ? [p] : [];
  });
}

const ids = new Map();
const perSubject = {};
const correctDist = { A: 0, B: 0, C: 0, D: 0, E: 0 };
let errors = 0;
let total = 0;

for (const file of files) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  const list = Array.isArray(data) ? data : data.questions;
  if (!Array.isArray(list)) { console.error(`✗ ${file}: expected an array or { questions: [] }`); errors++; continue; }
  list.forEach((q, i) => {
    total++;
    const where = `${file.replace(dir + "/", "")}#${i + 1} (${q?.id ?? "no id"})`;
    const problems = [];
    if (!q.id) problems.push("missing id");
    else if (ids.has(q.id)) problems.push(`duplicate id (also in ${ids.get(q.id)})`);
    else ids.set(q.id, where);
    if (!SUBJECTS.has(q.subject)) problems.push(`invalid subject "${q.subject}"`);
    for (const f of ["scenario", "question", "explanation"]) if (!q[f]?.trim?.()) problems.push(`missing ${f}`);
    if (!KEYS.includes(q.correct)) problems.push("invalid correct key");
    if (!Array.isArray(q.options) || q.options.length !== 5) problems.push("need exactly 5 options");
    else q.options.forEach((o, j) => {
      if (o.key !== KEYS[j]) problems.push(`option ${j + 1} key should be ${KEYS[j]}`);
      if (!o.text?.trim()) problems.push(`option ${KEYS[j]} missing text`);
      if (!o.explanation?.trim()) problems.push(`option ${KEYS[j]} missing explanation (recommended)`);
    });
    if (problems.length) { errors++; console.error(`✗ ${where}: ${problems.join("; ")}`); }
    perSubject[q.subject] = (perSubject[q.subject] ?? 0) + 1;
    if (KEYS.includes(q.correct)) correctDist[q.correct]++;
  });
}

console.log(`\n${total} questions in ${files.length} file(s).`);
console.table(perSubject);
console.log("Correct-answer distribution:", correctDist);
if (errors) { console.error(`\n${errors} invalid question(s).`); process.exit(1); }
console.log("✓ All questions valid.");
