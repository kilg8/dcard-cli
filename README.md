# dcard-cli

`dcard` turns a JSONL dataset into a Markdown dataset card. It counts records, measures field coverage, tallies labels, and reports text length ranges so a dataset can be described without opening it in a notebook.

## Quick start

git clone https://github.com/kilg8/dcard-cli
cd dcard-cli
node --experimental-strip-types src/cli.ts data.jsonl --out CARD.md

The command prints only the path it wrote. Without `--out` the card goes to stdout.

## Options

| Flag | Value | Default | Notes |
| --- | --- | --- | --- |
| `--out` | path | stdout | Target Markdown file |
| `--name` | string | input basename | Title used in the card |
| `--version` | none | none | Prints `dcard 0.1.0` |
| `--help` | none | none | Prints usage |

Exit codes: `0` success, `1` unreadable input, `2` bad flags or missing argument.

## Sample input

    {"text":"reset my password","label":"account"}
    {"text":"where is my invoice","label":"billing"}
    {"text":"reset my password again","label":"account"}

## Sample output

    # Dataset card: data

    | Metric | Value |
    | --- | --- |
    | Records | 3 |
    | Label field | label |
    | Mean text length | 19.7 |

    ## Label distribution

    | Label | Count | Share |
    | --- | --- | --- |
    | account | 2 | 66.7% |
    | billing | 1 | 33.3% |

## Field detection

Labels are read from the first matching field of `label`, `labels`, `category`, `class`, `intent`. Text length uses the first of `text`, `content`, `prompt`, `body`, `document`, `input`. Array values count once per label.

## Tests

node --experimental-strip-types --test tests/*.test.ts

Malformed lines are counted as skipped rather than failing the run, and the count is reported in the card.
