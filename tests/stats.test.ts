import test from "node:test";
import assert from "node:assert/strict";

import { computeStats, parseJsonl, summarizeFields } from "../src/stats.ts";

const SAMPLE = [
  '{"text":"first record","label":"news"}',
  '{"text":"second record","label":"blog"}',
  '{"text":"third record","label":"news"}',
].join("\n");

test("parseJsonl keeps object rows", () => {
  const { rows, skipped } = parseJsonl(SAMPLE);
  assert.equal(rows.length, 3);
  assert.equal(skipped, 0);
});

test("parseJsonl counts malformed lines", () => {
  const { rows, skipped } = parseJsonl('{"a":1}\nnot json\n[1,2]\n');
  assert.equal(rows.length, 1);
  assert.equal(skipped, 2);
});

test("summarizeFields reports coverage and types", () => {
  const { rows } = parseJsonl(SAMPLE);
  const fields = summarizeFields(rows);
  const text = fields.find((field) => field.name === "text");
  assert.ok(text);
  assert.equal(text.present, 3);
  assert.deepEqual(text.types, ["string"]);
});

test("computeStats picks label field and counts labels", () => {
  const stats = computeStats(SAMPLE);
  assert.equal(stats.records, 3);
  assert.equal(stats.labelField, "label");
  assert.deepEqual(stats.labels, [
    { label: "news", count: 2 },
    { label: "blog", count: 1 },
  ]);
});

test("computeStats measures text length", () => {
  const stats = computeStats(SAMPLE);
  assert.ok(stats.textLength);
  assert.equal(stats.textLength.min, 12);
  assert.equal(stats.textLength.max, 13);
});

test("empty input yields zeroed stats", () => {
  const stats = computeStats("");
  assert.equal(stats.records, 0);
  assert.equal(stats.labelField, null);
  assert.deepEqual(stats.labels, []);
  assert.equal(stats.textLength, null);
});

test("blank lines are ignored", () => {
  const { rows, skipped } = parseJsonl("\n\n  \n");
  assert.equal(rows.length, 0);
  assert.equal(skipped, 0);
});
