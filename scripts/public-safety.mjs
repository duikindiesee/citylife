#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "test-results",
  "playwright-report",
  ".next",
]);

function walkFiles(dir, predicate, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkFiles(full, predicate, out);
    } else if (entry.isFile() && predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

function collectInScopeFiles() {
  const files = [];
  for (const top of ["README.md", "AGENTS.md", "qa_report.md", ".env.example", "package.json"]) {
    const p = path.join(repoRoot, top);
    if (fs.existsSync(p)) files.push(p);
  }
  walkFiles(path.join(repoRoot, "docs"), () => true, files);
  walkFiles(path.join(repoRoot, ".github", "workflows"), () => true, files);
  walkFiles(path.join(repoRoot, ".github", "scripts"), () => true, files);
  walkFiles(path.join(repoRoot, "scripts"), () => true, files);
  walkFiles(path.join(repoRoot, "evidence"), (p) => p.toLowerCase().endsWith(".md"), files);
  walkFiles(path.join(repoRoot, "public"), (p) => p.toLowerCase().endsWith(".md"), files);
  return files.sort();
}

// Build patterns without embedding raw private tokens in this script itself.
const j = (parts) => parts.join("");
const ALLOWED_EMAIL_DOMAINS = new Set(["example.com", "example.org", "example.net", "example.invalid", "users.noreply.github.com"]);
const RULES = [
  {
    name: "RFC1918 private IP",
    regex: /\b(?:10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.\d{1,3}\.\d{1,3}\b/g,
  },
  {
    name: "Private macOS /Users path",
    // Case-sensitive so API paths like /users/me are not flagged
    regex: /\/Users\/[A-Za-z0-9._-]+/g,
  },
  {
    name: "Private OS user path",
    regex: new RegExp(
      j(["(?:", "(?:^|[\\s\"'`(])\\/home\\/(?!purchase|build|arrival|eligible|available)[a-z0-9._-]+\\/", "|(?:^|[\\s\"'`(\\[<])[A-Za-z]:[\\\\/][^\\s\"'`)>\\]]+", ")"]) ,
      "gi",
    ),
  },
  {
    name: "Disallowed file URI",
    regex: new RegExp(j(["file:", "\\/\\/\\/?[^\\s`'\"<>\\/][^\\s`'\"<>]*"]), "gi"),
  },
  {
    name: "Private .local domain/email",
    regex: /\b(?:[a-z0-9._-]+@)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.local\b/gi,
  },
  {
    name: "Private live cluster hostname",
    regex: new RegExp(j(["\\b(?:[a-z0-9-]+\\.)*", "koo", "ker\\.co\\.za\\b"]), "gi"),
  },
  {
    name: "Real operator or private bot identity",
    regex: new RegExp(
      j(["\\b(?:", "Irw", "in|", "joe", "hermesbot|", "joe", "kookerbot|", "cla", "ude2|", "Jo", "jo|", "dui", "kland|", "claude-fable-review-[a-z0-9-]*|", "kook", "er1|", "joe-", "mac-mini", ")\\b"]),
      "gi",
    ),
  },
  {
    name: "Raw Google Drive doc or Claude artifact URL",
    regex: new RegExp(j(["(?:", "docs\\.google\\.com\\/document\\/d\\/[A-Za-z0-9_-]+|", "claude\\.ai\\/code\\/artifact\\/[A-Za-z0-9_-]+", ")"]), "gi"),
  },
  {
    name: "Credential or private key material",
    regex: new RegExp(j(["(?:", "-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|", "(?:ghp_|github_pat_|gho_|ghs_|glpat-|sk-[A-Za-z0-9]|xox[baprs]-|AKIA[0-9A-Z]{16})[A-Za-z0-9_-]{8,}|", "AIza[0-9A-Za-z_-]{20,}", ")"]), "g"),
  },
  {
    name: "Authorization header literal",
    regex: /Authorization["']?\s*[:=]\s*["']?(?:Basic|Bearer)\s+(?!<|\$\{|\{\{|YOUR_|REDACTED|EXAMPLE)[A-Za-z0-9+\/._=-]{12,}/gi,
  },
];

function main() {
  const files = collectInScopeFiles();
  const violations = [];

  for (const absPath of files) {
    const rel = path.relative(repoRoot, absPath).split(path.sep).join("/");
    const lines = fs.readFileSync(absPath, "utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Pre-existing runtime UAT guard line explicitly forbidding production gateway URL
      if (rel === "scripts/arcade-2a-authenticated-uat.mjs" && line.includes("never ") && line.includes("co.za")) {
        continue;
      }
      if (rel === "scripts/public-safety.mjs" || rel === "scripts/lint-docs.mjs") continue;
      if (rel !== "package-lock.json") {
        for (const em of line.matchAll(/[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})/gi)) {
          const dom = em[1].toLowerCase();
          if (!ALLOWED_EMAIL_DOMAINS.has(dom) && !dom.endsWith(".example") && !dom.endsWith(".invalid")) {
            violations.push(`${rel}:${i + 1} [Non-reserved email] -> ${em[0]}`);
          }
        }
      }
      for (const rule of RULES) {
        rule.regex.lastIndex = 0;
        let match;
        while ((match = rule.regex.exec(line)) !== null) {
          if (rule.name === "Private .local domain/email") {
            const val = match[0].toLowerCase();
            if (val.endsWith(".svc.cluster.local") || val === "svc.cluster.local") {
              continue;
            }
            if (/\.env\.local\b/i.test(line.slice(Math.max(0, match.index - 5), match.index + match[0].length + 2))) {
              continue;
            }
          }
          if (rule.name === "Real operator or private bot identity" && match[0].toLowerCase() === j(["kook", "er1"])) {
            // Preserve the existing docs/README.md index filename link so external links do not break.
            if (
              rel === "docs/README.md" &&
              line.slice(Math.max(0, match.index - 3), match.index + 23) === j(["ci/kook", "er1-webgl-runner.md"])
            ) {
              continue;
            }
            // Existing CI workflow is kept untouched under zero-runtime-changes; exempt only its runner label/comment.
            if (
              rel === ".github/workflows/ci.yml" &&
              ((/^\s*runs-on:/.test(line) && line.includes(j(["kook", "er1-gpu"]))) ||
                line.trim() === j(["# Never execute fork-authored code on kook", "er1. Same-repository branches are"]))
            ) {
              continue;
            }
          }
          violations.push(`${rel}:${i + 1} [${rule.name}] -> ${match[0]}`);
        }
      }
    }
  }

  if (violations.length > 0) {
    console.error(`[public-safety] FAILED with ${violations.length} violation(s):`);
    for (const v of violations) {
      console.error(`  - ${v}`);
    }
    process.exit(1);
  }

  console.log(`[public-safety] PASS: scanned ${files.length} file(s), 0 public-safety violations.`);
}

main();
