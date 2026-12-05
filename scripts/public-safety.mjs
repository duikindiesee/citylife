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
    regex: /(?<![A-Za-z0-9._\/-])\/Users\/(?!example(?=$|[\/\s`"'),;:*\]}>!?]))[A-Za-z0-9._-]+(?:\/|$|(?=[\s`"'),;:*\]}>!?]))/g,
  },
  {
    name: "Private OS user path",
    regex: new RegExp(
      j([
        "(?:",
        "(?<![A-Za-z0-9._\\/-])\\/home\\/(?!(?:bot|agent|runner|app|node|nonroot|hermes|purchase|arrival|eligible-neighbourhoods|build|available-plots)(?=$|[\\/\\s`\"'),;:*\\]}>!?]))[A-Za-z0-9._-]+(?:\\/|$|(?=[\\s`\"'),;:*\\]}>!?]))",
        "|(?:^|[\\s\"'`(\\[<*{!])[A-Za-z]:[\\\\/][^\\s\"'`')>\\]}*!?]+",
        ")",
      ]),
      "gi",
    ),
  },
  {
    name: "Disallowed file URI",
    regex: new RegExp(j(["file:", "\\/\\/\\/*[^\\s`'\"<>\\/][^\\s`'\"<>]*"]), "gi"),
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
      j(["\\b(?:", "Irw", "in(?:_[A-Za-z0-9_]+)?|", "joe", "hermesbot|", "joe", "kookerbot|", "cla", "ude2|", "Jo", "jo|", "dui", "kland|", "claude-fable-review-[a-z0-9-]*|", "kook", "er1|", "joe-", "mac-mini", ")\\b"]),
      "gi",
    ),
  },
  {
    name: "Raw Google Drive doc or Claude artifact URL",
    regex: new RegExp(j(["(?:", "docs\\.google\\.com\\/document\\/d\\/[A-Za-z0-9_-]+|", "claude\\.ai\\/code\\/artifact\\/[A-Za-z0-9_-]+", ")"]), "gi"),
  },
  {
    name: "Credential or private key material",
    regex: new RegExp(j(["(?:", "-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|", "(?:ghp_|github_pat_|gho_|ghs_|ghu_|glpat-|sk-[A-Za-z0-9]|xox[baprs]-)[A-Za-z0-9_-]{8,}|", "AKIA[0-9A-Z]{16}|", "AIza[0-9A-Za-z_-]{20,}", ")"]), "g"),
  },
  {
    name: "Authorization header literal",
    regex: /Authorization["']?\s*[:=]\s*["']?(?:Basic|Bearer)\s+(?!<|\$\{|\{\{|YOUR_|REDACTED|EXAMPLE)[A-Za-z0-9+\/._=-]{12,}/gi,
  },
];


const ALLOWLIST_BLOCK_DECL_RE =
  /^\s*(?:(?:export\s+)?(?:const|let|var)\s+)?[A-Za-z0-9_]*(?:allowlist|allowed(?:[A-Za-z0-9_]*(?:email|domain|host|local|fixture)s?))\s*[:=]\s*(?:new\s+(?:Set|Map)\s*\(|\[)/i;

const REGEX_PRECEDING_KEYWORDS = new Set([
  'return', 'throw', 'case', 'delete', 'void', 'typeof',
  'in', 'instanceof', 'new', 'else', 'do', 'yield', 'await', 'of',
]);

function isValidAfterRegexEnd(line, end) {
  const rest = line.slice(end);
  if (!rest) return true;
  if (/^[A-Za-z0-9_$]/.test(rest)) return false;
  return /^\s*(?:$|[,;\])}.?:&|=!+\-*\/%<>^~]|\/\/|\/\*|\b(?:in|instanceof|as|satisfies)\b)/.test(rest);
}

function scanRegexLiteralEnd(line, slashIdx) {
  let j = slashIdx + 1;
  let inCharClass = false;
  while (j < line.length) {
    const ch = line[j];
    if (ch === '\\') { j += 2; continue; }
    if (ch === '[') { inCharClass = true; j += 1; continue; }
    if (ch === ']' && inCharClass) { inCharClass = false; j += 1; continue; }
    if (ch === '/' && !inCharClass) {
      if (j === slashIdx + 1) break;
      let end = j + 1;
      while (end < line.length && /[dgimsuvy]/i.test(line[end])) end += 1;
      if (isValidAfterRegexEnd(line, end)) return end;
      break;
    }
    j += 1;
  }
  j = slashIdx + 1;
  while (j < line.length) {
    const ch = line[j];
    if (ch === '\\') { j += 2; continue; }
    if (ch === '/') {
      if (j === slashIdx + 1) return -1;
      let end = j + 1;
      while (end < line.length && /[dgimsuvy]/i.test(line[end])) end += 1;
      if (isValidAfterRegexEnd(line, end)) return end;
      return -1;
    }
    j += 1;
  }
  return -1;
}

function scanQuotedEnd(line, quoteIdx, quoteChar) {
  let j = quoteIdx + 1;
  while (j < line.length) {
    if (line[j] === '\\') { j += 2; continue; }
    if (line[j] === quoteChar) return j + 1;
    j += 1;
  }
  return line.length;
}

function processDetectorLine(line, state = {}) {
  let delta = 0;
  let out = '';
  let i = 0;
  let regexAllowed = true;
  let inBlockComment = Boolean(state.inBlockComment);
  let regExpParenDepth = Number(state.regExpParenDepth || 0);

  while (i < line.length) {
    if (inBlockComment) {
      const closeIdx = line.indexOf('*/', i);
      if (closeIdx === -1) { out += line.slice(i); break; }
      out += line.slice(i, closeIdx + 2);
      i = closeIdx + 2;
      inBlockComment = false;
      continue;
    }
    if (regExpParenDepth > 0) {
      const c = line[i];
      if (c === '/' && line[i + 1] === '/') { out += line.slice(i); break; }
      if (c === '/' && line[i + 1] === '*') {
        const closeIdx = line.indexOf('*/', i + 2);
        if (closeIdx === -1) { out += line.slice(i); inBlockComment = true; break; }
        out += line.slice(i, closeIdx + 2);
        i = closeIdx + 2;
        continue;
      }
      if (c === '"' || c === "'" || c === "`") { i = scanQuotedEnd(line, i, c); continue; }
      if (c === '(') regExpParenDepth += 1;
      else if (c === ')') {
        regExpParenDepth -= 1;
        if (regExpParenDepth === 0) { out += ')'; regexAllowed = false; i += 1; continue; }
      }
      i += 1;
      continue;
    }
    const ch = line[i];
    if (/\s/.test(ch)) { out += ch; i += 1; continue; }
    if (ch === '/' && line[i + 1] === '/') { out += line.slice(i); break; }
    if (ch === '/' && line[i + 1] === '*') {
      const closeIdx = line.indexOf('*/', i + 2);
      if (closeIdx === -1) { out += line.slice(i); inBlockComment = true; break; }
      out += line.slice(i, closeIdx + 2);
      i = closeIdx + 2;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      const end = scanQuotedEnd(line, i, ch);
      const lit = line.slice(i, end);
      out += /^(['"])env\.local\1$/i.test(lit) ? '""' : lit;
      i = end;
      regexAllowed = false;
      continue;
    }
    if (ch === '/' && regexAllowed && line[i + 1] !== '/' && line[i + 1] !== '*') {
      const regexEnd = scanRegexLiteralEnd(line, i);
      if (regexEnd !== -1) { out += '/'; i = regexEnd; regexAllowed = false; continue; }
    }
    if (line.startsWith('new', i) && !/[A-Za-z0-9_$]/.test(line[i - 1] || '') && /^new\s+RegExp\s*\(/.test(line.slice(i))) {
      const m = line.slice(i).match(/^new\s+RegExp\s*\(/);
      out += 'new RegExp('; 
      i += m[0].length;
      regExpParenDepth = 1;
      regexAllowed = false;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_$]/.test(line[j])) j += 1;
      const ident = line.slice(i, j);
      out += ident;
      regexAllowed = REGEX_PRECEDING_KEYWORDS.has(ident);
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[0-9A-Za-z._]/.test(line[j])) j += 1;
      out += line.slice(i, j);
      regexAllowed = false;
      i = j;
      continue;
    }
    if (ch === '[' || ch === '(') { delta += 1; out += ch; regexAllowed = true; i += 1; continue; }
    if (ch === ']' || ch === ')') { delta -= 1; out += ch; regexAllowed = false; i += 1; continue; }
    if ((ch === '+' && line[i + 1] === '+') || (ch === '-' && line[i + 1] === '-')) {
      out += ch + ch; regexAllowed = false; i += 2; continue;
    }
    out += ch;
    regexAllowed = ch !== '.';
    i += 1;
  }
  return { delta, sanitized: out, inBlockComment, regExpParenDepth };
}

function main() {
  const files = collectInScopeFiles();
  const violations = [];

  for (const absPath of files) {
    const rel = path.relative(repoRoot, absPath).split(path.sep).join("/");
    const isDetector = rel === "scripts/public-safety.mjs" || rel === "scripts/lint-docs.mjs";
    let inAllowlistBlock = false;
    let allowlistBlockDepth = 0;
    let inBlockComment = false;
    let regExpParenDepth = 0;
    const lines = fs.readFileSync(absPath, "utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      let line = rawLine;
      let exemptDomainsInAllowlist = false;
      // Pre-existing runtime UAT guard line explicitly forbidding production gateway URL
      if (rel === "scripts/arcade-2a-authenticated-uat.mjs" && rawLine.includes("never ") && rawLine.includes("co.za")) {
        continue;
      }
      if (isDetector) {
        const wasInAllowlist = inAllowlistBlock;
        const proc = processDetectorLine(rawLine, { inBlockComment, regExpParenDepth });
        inBlockComment = proc.inBlockComment;
        regExpParenDepth = proc.regExpParenDepth;
        line = proc.sanitized;
        if (wasInAllowlist) {
          exemptDomainsInAllowlist = true;
          allowlistBlockDepth += proc.delta;
          if (allowlistBlockDepth <= 0) { inAllowlistBlock = false; allowlistBlockDepth = 0; }
        } else if (ALLOWLIST_BLOCK_DECL_RE.test(rawLine)) {
          exemptDomainsInAllowlist = true;
          if (proc.delta > 0) { inAllowlistBlock = true; allowlistBlockDepth = proc.delta; }
        }
      }
      if (rel !== "package-lock.json" && !exemptDomainsInAllowlist) {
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
          if (rule.name === "Disallowed file URI" && /^file:\/\/\/android_asset\//i.test(match[0])) {
            continue;
          }
          if (rule.name === "Private .local domain/email") {
            if (exemptDomainsInAllowlist) continue;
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
