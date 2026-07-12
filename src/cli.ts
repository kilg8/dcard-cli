import { writeFileSync } from "node:fs";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";

import { renderCard } from "./card.ts";
import { loadStats } from "./stats.ts";

const VERSION = "0.1.0";

const USAGE = `dcard - build a Markdown dataset card from JSONL

Usage:
  dcard <data.jsonl> [--out CARD.md] [--name my-dataset]

Options:
  --out <path>    write the card to a file instead of stdout
  --name <label>  dataset name used in the card title
  --version       print the version and exit
  --help          print this help and exit
`;

export type CliOptions = {
  input: string;
  out: string | null;
  name: string | null;
  help: boolean;
  version: boolean;
};

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { input: "", out: null, name: null, help: false, version: false };
  const positional: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }
    if (arg === "--version") {
      options.version = true;
      continue;
    }
    if (arg === "--out" || arg === "--name") {
      const value = argv[index + 1];
      if (value === undefined) throw new Error(`missing value for ${arg}`);
      if (arg === "--out") options.out = value;
      else options.name = value;
      index += 1;
      continue;
    }
    if (arg.startsWith("--out=")) {
      options.out = arg.slice("--out=".length);
      continue;
    }
    if (arg.startsWith("--name=")) {
      options.name = arg.slice("--name=".length);
      continue;
    }
    if (arg.startsWith("-")) throw new Error(`unknown flag: ${arg}`);
    positional.push(arg);
  }
  options.input = positional[0] ?? "";
  return options;
}

export function main(argv: string[]): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    return 2;
  }
  if (options.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (options.version) {
    process.stdout.write(`dcard ${VERSION}\n`);
    return 0;
  }
  if (options.input.length === 0) {
    process.stderr.write("no input file given\n");
    return 2;
  }
  let stats: ReturnType<typeof loadStats>;
  try {
    stats = loadStats(options.input);
  } catch (error) {
    process.stderr.write(`cannot read ${options.input}: ${(error as Error).message}\n`);
    return 1;
  }
  const card = renderCard(stats, {
    name: options.name ?? basename(options.input).replace(/\.jsonl?$/i, ""),
    source: options.input,
    generatedAt: new Date().toISOString().slice(0, 10),
  });
  if (options.out) {
    writeFileSync(options.out, card, "utf8");
    process.stdout.write(`wrote ${options.out}\n`);
  } else {
    process.stdout.write(card);
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
