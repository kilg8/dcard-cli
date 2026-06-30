import { readFileSync } from "node:fs";

export type FieldSummary = {
  name: string;
  present: number;
  types: string[];
};

export type LabelCount = {
  label: string;
  count: number;
};

export type LengthSummary = {
  min: number;
  max: number;
  mean: number;
  total: number;
};

export type DatasetStats = {
  records: number;
  skipped: number;
  fields: FieldSummary[];
  labelField: string | null;
  labels: LabelCount[];
  textField: string | null;
  textLength: LengthSummary | null;
};

const LABEL_FIELDS = ["label", "labels", "category", "class", "intent"];
const TEXT_FIELDS = ["text", "content", "prompt", "body", "document", "input"];

function typeOf(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

export function parseJsonl(raw: string): { rows: Record<string, unknown>[]; skipped: number } {
  const rows: Record<string, unknown>[] = [];
  let skipped = 0;
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.length === 0) continue;
    try {
      const value: unknown = JSON.parse(trimmed);
      if (value !== null && typeof value === "object" && !Array.isArray(value)) {
        rows.push(value as Record<string, unknown>);
      } else {
        skipped += 1;
      }
    } catch {
      skipped += 1;
    }
  }
  return { rows, skipped };
}

export function pickField(rows: Record<string, unknown>[], candidates: string[]): string | null {
  for (const candidate of candidates) {
    if (rows.some((row) => candidate in row)) return candidate;
  }
  return null;
}

export function summarizeFields(rows: Record<string, unknown>[]): FieldSummary[] {
  const seen = new Map<string, { present: number; types: Set<string> }>();
  for (const row of rows) {
    for (const [key, value] of Object.entries(row)) {
      const entry = seen.get(key) ?? { present: 0, types: new Set<string>() };
      entry.present += 1;
      entry.types.add(typeOf(value));
      seen.set(key, entry);
    }
  }
  const summaries: FieldSummary[] = [];
  for (const [name, entry] of seen) {
    summaries.push({ name, present: entry.present, types: [...entry.types].sort() });
  }
  summaries.sort((a, b) => b.present - a.present || a.name.localeCompare(b.name));
  return summaries;
}

export function collectLabels(rows: Record<string, unknown>[], field: string): LabelCount[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = row[field];
    const items: unknown[] = Array.isArray(value) ? value : [value];
    for (const item of items) {
      if (typeof item === "string" && item.length > 0) {
        counts.set(item, (counts.get(item) ?? 0) + 1);
      } else if (typeof item === "number") {
        const key = String(item);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
  }
  const labels: LabelCount[] = [];
  for (const [label, count] of counts) labels.push({ label, count });
  labels.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  return labels;
}

export function lengthSummary(rows: Record<string, unknown>[], field: string): LengthSummary | null {
  const lengths: number[] = [];
  for (const row of rows) {
    const value = row[field];
    if (typeof value === "string") lengths.push(value.length);
  }
  if (lengths.length === 0) return null;
  let total = 0;
  let min = lengths[0];
  let max = lengths[0];
  for (const length of lengths) {
    total += length;
    if (length < min) min = length;
    if (length > max) max = length;
  }
  return { min, max, mean: total / lengths.length, total };
}

export function computeStats(raw: string): DatasetStats {
  const { rows, skipped } = parseJsonl(raw);
  const labelField = pickField(rows, LABEL_FIELDS);
  const textField = pickField(rows, TEXT_FIELDS);
  return {
    records: rows.length,
    skipped,
    fields: summarizeFields(rows),
    labelField,
    labels: labelField ? collectLabels(rows, labelField) : [],
    textField,
    textLength: textField ? lengthSummary(rows, textField) : null,
  };
}

export function loadStats(path: string): DatasetStats {
  return computeStats(readFileSync(path, "utf8"));
}
