import type { DatasetStats } from "./stats.ts";

export type CardOptions = {
  name: string;
  source: string;
  generatedAt?: string;
};

function row(cells: string[]): string {
  return `| ${cells.join(" | ")} |`;
}

function share(count: number, total: number): string {
  if (total <= 0) return "0.0%";
  return `${((count / total) * 100).toFixed(1)}%`;
}

export function renderCard(stats: DatasetStats, options: CardOptions): string {
  const lines: string[] = [];
  lines.push(`# Dataset card: ${options.name}`, "");
  lines.push(`Source: \`${options.source}\``);
  if (options.generatedAt) lines.push(`Generated: ${options.generatedAt}`);
  lines.push("", "## Summary", "");
  lines.push(row(["Metric", "Value"]), row(["---", "---"]));
  lines.push(row(["Records", String(stats.records)]));
  lines.push(row(["Skipped lines", String(stats.skipped)]));
  lines.push(row(["Label field", stats.labelField ?? "none"]));
  lines.push(row(["Text field", stats.textField ?? "none"]));
  if (stats.textLength) {
    lines.push(row(["Mean text length", stats.textLength.mean.toFixed(1)]));
    lines.push(row(["Min / max length", `${stats.textLength.min} / ${stats.textLength.max}`]));
  }
  lines.push("", "## Field coverage", "");
  if (stats.fields.length === 0) {
    lines.push("No fields were detected in the input.");
  } else {
    lines.push(row(["Field", "Present", "Coverage", "Types"]), row(["---", "---", "---", "---"]));
    for (const field of stats.fields) {
      const cells = [field.name, String(field.present), share(field.present, stats.records), field.types.join(", ")];
      lines.push(row(cells));
    }
  }
  lines.push("", "## Label distribution", "");
  if (stats.labels.length === 0) {
    lines.push("No label field detected.");
  } else {
    lines.push(row(["Label", "Count", "Share"]), row(["---", "---", "---"]));
    for (const label of stats.labels) {
      lines.push(row([label.label, String(label.count), share(label.count, stats.records)]));
    }
  }
  lines.push("", "## Notes", "");
  lines.push(`- Card produced by dcard from ${stats.records} valid records.`);
  if (stats.skipped > 0) {
    lines.push(`- ${stats.skipped} lines were skipped because they were not JSON objects.`);
  }
  lines.push("- Label shares count multi-label rows once per label.");
  lines.push("");
  return lines.join("\n");
}
