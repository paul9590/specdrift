# SpecDrift

A browser-local release review for JSON, YAML and CSV. Open a preset, or select a format and replace both editors with files or pasted text. Changes update on edit. Search the full finding or filter by severity. Mark the checks you performed, then copy the PR comment or download Markdown and JSON. Filters never hide findings from exports. Editing either input resets the checklist.

## Run

Use Node 24 and npm in this directory.

```sh
npm ci
npm test
npm run build
npm run preview
```

Open the printed localhost URL. For development use `npm run dev`. Copy requires clipboard permission on localhost or HTTPS. The download works independently.

## How to read the findings

- Breaking Change covers removals, type changes, new required fields, narrowed enums and mismatched placeholder tokens such as `{{name}}`, `{id}` and `%s`.
- Risky Change covers other value edits, including a dedicated warning for absolute price shifts of at least 20% of the original value. Check price, rate, amount and cost columns. A move from zero is flagged too.
- Safe Addition marks ordinary new keys. Review this heuristic for strict consumers. New constraints may need manual review.

Compare an OpenAPI document or a JSON Schema directly as JSON or YAML. Paths use slash-separated segments with ~0 and ~1 escapes. Arrays are positional except for required and enum sets. This is structural triage. It does not resolve references, prove compatibility, infer request versus response semantics or interpret every schema keyword. Use contract tests before release.

Use matching CSV headers with a stable unique ID in column one. Remaining plain decimal cells are numbers. Standard JavaScript number precision applies. Use objects or arrays for JSON and YAML. Avoid aliases. Limits per comparison include 250,000 characters per input, 80 nesting levels, 20,000 visits and up to 1,000 findings. Split larger documents. Use sanitized samples only. No analytics or remote comparison service. Exported reports contain values and should be reviewed before posting.

## AWS Agent Toolkit / Amplify skill

Installed from [AWS](https://github.com/aws/agent-toolkit-for-aws) during development.

```sh
npx -y skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify
npx skills list
```

The pinned source is recorded in skills-lock.json. I used aws-amplify's hosting reference to align the frontend build in amplify.yml with Vite's dist directory. No backend phase or AWS keys are needed. The build checks TypeScript and produces dist/index.html. For Amplify Gen 3 Basic, the [onboarding reference](https://github.com/aws/agent-toolkit-for-aws/blob/b4f86015f37d16b3d0d093b58f40013da9f06489/skills/core-skills/aws-amplify/references/getting-started.md) describes creating an app with the latest AWS CLI v2. Verify the generated amplify.jsonc uses dist for deploy.output_directory. Gen 3 uses that configuration separately from the YAML hosting spec.

MIT. See LICENSE. Dependency notices are in public/.
