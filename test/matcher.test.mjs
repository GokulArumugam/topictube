// Run: node test/matcher.test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
globalThis.chrome = { storage: { local: {} } };
new Function(readFileSync(new URL("../src/shared.js", import.meta.url), "utf8"))();
const { buildMatcher, DEFAULT_SETTINGS, clone } = globalThis.TopicTube;
const judge = buildMatcher(clone(DEFAULT_SETTINGS));

const show = [
  "Build an ETL pipeline with Apache Airflow",
  "Databricks vs Snowflake in 2026",
  "What is a Data Lakehouse?",
  "I tried every AI coding tool",
  "OpenAI just released GPT-5",
  "Intro to PySpark for beginners",
  "How LLMs actually work",
  "Kafka explained in 10 minutes",
  "dbt + DuckDB local analytics stack",
];
const hide = [
  "Funniest cat compilation 2026",
  "Thailand travel vlog",          // contains "ai" inside a word
  "Gordon Ramsay makes pasta",
  "Top 10 football goals",
  "Email marketing tips",          // "ai" inside "Email"
  "Minecraft hardcore day 100",
];
for (const t of show) assert.equal(judge({ title: t }), "show", `should show: ${t}`);
for (const t of hide) assert.equal(judge({ title: t }), "hide", `should hide: ${t}`);
assert.equal(judge({ title: "Weekly vlog", channel: "Seattle Data Guy" }), "show", "allowed channel");

const s = clone(DEFAULT_SETTINGS);
s.blockKeywords = ["reaction", "/\\bshorts?\\b/"];
const j2 = buildMatcher(s);
assert.equal(j2({ title: "AI reaction video" }), "hide", "block keyword wins");
s.topics.find((t) => t.id === "ai").on = false;
assert.equal(buildMatcher(s)({ title: "OpenAI news" }), "hide", "disabled topic");
console.log(`ok — ${show.length + hide.length + 3} checks passed`);
