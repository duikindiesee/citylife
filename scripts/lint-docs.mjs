#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const repoRoot = path.resolve(import.meta.dirname, "..");
const args = new Set(process.argv.slice(2));
const requireMermaid = args.has("--require-mermaid");

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "test-results",
  "playwright-report",
  ".next",
]);

function walkMarkdown(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkMarkdown(path.join(dir, entry.name), out);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function toPosix(p) {
  return p.split(path.sep).join("/");
}

function githubSlug(headingText) {
  return headingText
    .trim()
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

function extractHeadings(markdown) {
  const slugs = new Set();
  const counts = new Map();
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen) {
        inFence = false;
      }
      continue;
    }
    if (inFence) continue;
    const h = line.match(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/);
    if (!h) continue;
    const base = githubSlug(h[1]);
    if (!base) continue;
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    slugs.add(seen === 0 ? base : `${base}-${seen}`);
  }
  return slugs;
}

function extractLinks(markdown) {
  const results = [];
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen) {
        inFence = false;
      }
      continue;
    }
    if (inFence) continue;

    // Strip inline code spans so `[foo](bar)` examples inside backticks aren't parsed as links
    const stripped = line.replace(/`[^`]*`/g, (m) => " ".repeat(m.length));

    let pos = 0;
    while (pos < stripped.length) {
      const openBracket = stripped.indexOf("[", pos);
      if (openBracket === -1) break;
      const isImage = openBracket > 0 && stripped[openBracket - 1] === "!";
      const closeBracket = stripped.indexOf("]", openBracket + 1);
      if (closeBracket === -1) break;

      // Require immediate `](` per CommonMark (rejects prose `Block[] (...)` or `[Tag] (...)`)
      if (stripped[closeBracket + 1] !== "(") {
        pos = closeBracket + 1;
        continue;
      }

      const startTarget = closeBracket + 2;
      let target = "";
      let endParen = -1;

      if (stripped[startTarget] === "<") {
        const closeAngle = stripped.indexOf(">", startTarget + 1);
        if (closeAngle !== -1 && stripped[closeAngle + 1] === ")") {
          target = stripped.slice(startTarget + 1, closeAngle).trim();
          endParen = closeAngle + 1;
        }
      }

      if (endParen === -1) {
        let depth = 1;
        let i = startTarget;
        while (i < stripped.length && depth > 0) {
          if (stripped[i] === "(") depth++;
          else if (stripped[i] === ")") depth--;
          if (depth === 0) {
            endParen = i;
            break;
          }
          i++;
        }
        if (endParen === -1) {
          pos = closeBracket + 2;
          continue;
        }
        const rawInner = stripped.slice(startTarget, endParen).trim();
        target = rawInner.replace(/\s+["'][^"']*["']\s*$/, "").trim();
      }

      if (target) {
        results.push({ line: idx + 1, target, isImage });
      }
      pos = endParen + 1;
    }
  }
  return results;
}

function extractMermaidBlocks(markdown) {
  const blocks = [];
  const lines = markdown.split(/\r?\n/);
  let inMermaid = false;
  let inOtherFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  let startLine = 0;
  let buf = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const info = fenceMatch[2].trim().toLowerCase();
      if (!inMermaid && !inOtherFence) {
        fenceChar = marker[0];
        fenceLen = marker.length;
        if (info === "mermaid") {
          inMermaid = true;
          startLine = i + 1;
          buf = [];
        } else {
          inOtherFence = true;
        }
        continue;
      }
      if (marker[0] === fenceChar && marker.length >= fenceLen) {
        if (inMermaid) {
          blocks.push({ startLine, code: buf.join("\n") });
          inMermaid = false;
          buf = [];
        } else {
          inOtherFence = false;
        }
        continue;
      }
    }
    if (inMermaid) {
      buf.push(line);
    }
  }
  return blocks;
}

async function resolveMermaidAndJsdom() {
  const candidates = [];
  if (process.env.MERMAID_NODE_MODULES) {
    candidates.push(process.env.MERMAID_NODE_MODULES);
  }
  if (process.env.NODE_PATH) {
    for (const p of process.env.NODE_PATH.split(path.delimiter).filter(Boolean)) {
      candidates.push(p);
    }
  }
  candidates.push(path.join(repoRoot, "node_modules"));
  candidates.push(path.resolve(repoRoot, "..", "kooker-web", "node_modules"));

  for (const baseDir of candidates) {
    const mermaidPkg = path.join(baseDir, "mermaid", "package.json");
    const jsdomPkg = path.join(baseDir, "jsdom", "package.json");
    if (fs.existsSync(mermaidPkg) && fs.existsSync(jsdomPkg)) {
      const req = createRequire(path.join(baseDir, "_resolver.cjs"));
      const { JSDOM } = req(path.join(baseDir, "jsdom"));
      const dom = new JSDOM("<!DOCTYPE html><html><body><div id='m'></div></body></html>", {
        pretendToBeVisual: true,
      });
      const win = dom.window;

      class CSSStyleSheetShim {
        constructor() {
          this.cssRules = [];
        }
        replaceSync(css) {
          this.cssRules = css ? [{ cssText: css }] : [];
        }
        insertRule(rule, index = this.cssRules.length) {
          this.cssRules.splice(index, 0, { cssText: rule });
          return index;
        }
        deleteRule(index) {
          this.cssRules.splice(index, 1);
        }
      }

      globalThis.window = win;
      globalThis.document = win.document;
      globalThis.DOMParser = win.DOMParser;
      globalThis.XMLSerializer = win.XMLSerializer;
      globalThis.CSSStyleSheet = globalThis.CSSStyleSheet || CSSStyleSheetShim;
      win.CSSStyleSheet = win.CSSStyleSheet || globalThis.CSSStyleSheet;
      if (win.SVGElement && !win.SVGElement.prototype.getBBox) {
        win.SVGElement.prototype.getBBox = function () {
          const textLen = (this.textContent || "").length;
          return { x: 0, y: 0, width: Math.max(40, textLen * 7), height: 20 };
        };
      }
      if (win.SVGElement && !win.SVGElement.prototype.getComputedTextLength) {
        win.SVGElement.prototype.getComputedTextLength = function () {
          return (this.textContent || "").length * 7;
        };
      }
      if (win.SVGElement && !win.SVGElement.prototype.getTotalLength) {
        win.SVGElement.prototype.getTotalLength = function () {
          return 100;
        };
      }

      const mermaidEntry = path.join(baseDir, "mermaid", "dist", "mermaid.core.mjs");
      const mermaidMod = fs.existsSync(mermaidEntry)
        ? await import(pathToFileURL(mermaidEntry).href)
        : req(path.join(baseDir, "mermaid"));
      const mermaid = mermaidMod.default ?? mermaidMod;
      return { mermaid, source: baseDir };
    }
  }
  return null;
}

async function main() {
  const mdFiles = walkMarkdown(repoRoot).sort();
  const headingsByFile = new Map();
  const linksByFile = new Map();
  const errors = [];

  for (const absPath of mdFiles) {
    const content = fs.readFileSync(absPath, "utf8");
    headingsByFile.set(absPath, extractHeadings(content));
    linksByFile.set(absPath, extractLinks(content));
  }

  // 1. Validate relative links, image targets, and heading anchors
  for (const absPath of mdFiles) {
    const relFromRepo = toPosix(path.relative(repoRoot, absPath));
    for (const { line, target, isImage } of linksByFile.get(absPath)) {
      if (/^(https?:|mailto:|tel:|data:)/i.test(target)) continue;
      if (/^file:\/\//i.test(target)) {
        errors.push(`${relFromRepo}:${line}: disallowed file:// URI (${target})`);
        continue;
      }
      if (/^[A-Za-z]:[\\/]/.test(target) || /^\/(?:Users|home)\//i.test(target)) {
        errors.push(`${relFromRepo}:${line}: disallowed OS-absolute path (${target})`);
        continue;
      }

      const hashIdx = target.indexOf("#");
      const rawPath = hashIdx === -1 ? target : target.slice(0, hashIdx);
      const rawAnchor = hashIdx === -1 ? "" : decodeURIComponent(target.slice(hashIdx + 1));

      let resolvedTarget = absPath;
      if (rawPath) {
        const cleanPath = decodeURIComponent(rawPath);
        resolvedTarget = cleanPath.startsWith("/")
          ? path.join(repoRoot, cleanPath.slice(1))
          : path.resolve(path.dirname(absPath), cleanPath);

        if (!fs.existsSync(resolvedTarget)) {
          errors.push(`${relFromRepo}:${line}: broken ${isImage ? "image" : "relative"} link (${target})`);
          continue;
        }
      } else if (isImage) {
        errors.push(`${relFromRepo}:${line}: broken image link (${target})`);
        continue;
      }

      if (rawAnchor && !isImage) {
        let anchorTargetFile = resolvedTarget;
        if (fs.statSync(anchorTargetFile).isDirectory()) {
          anchorTargetFile = path.join(anchorTargetFile, "README.md");
        }
        const slugs = headingsByFile.get(anchorTargetFile);
        if (slugs && !slugs.has(rawAnchor.toLowerCase())) {
          errors.push(`${relFromRepo}:${line}: broken heading anchor #${rawAnchor} in ${toPosix(path.relative(repoRoot, anchorTargetFile))}`);
        }
      }
    }
  }

  // 2. Index completeness: docs/README.md and docs/specs/README.md
  const docsReadme = path.join(repoRoot, "docs", "README.md");
  const specsReadme = path.join(repoRoot, "docs", "specs", "README.md");
  if (!fs.existsSync(docsReadme)) {
    errors.push("docs/README.md is missing");
  } else {
    const docsTargets = new Set(
      linksByFile
        .get(docsReadme)
        .filter((l) => !l.isImage)
        .map((l) => {
          const p = l.target.split("#")[0];
          return p ? path.resolve(path.dirname(docsReadme), decodeURIComponent(p)) : "";
        }),
    );
    if (!docsTargets.has(specsReadme)) {
      errors.push("docs/README.md must link specs/README.md");
    }
    for (const absPath of mdFiles) {
      const rel = toPosix(path.relative(repoRoot, absPath));
      if (!rel.startsWith("docs/")) continue;
      if (rel === "docs/README.md" || rel.startsWith("docs/specs/")) continue;
      if (!docsTargets.has(absPath)) {
        errors.push(`docs/README.md is missing index link to ${rel}`);
      }
    }
  }

  if (!fs.existsSync(specsReadme)) {
    errors.push("docs/specs/README.md is missing");
  } else {
    const specsTargets = new Set(
      linksByFile
        .get(specsReadme)
        .filter((l) => !l.isImage)
        .map((l) => {
          const p = l.target.split("#")[0];
          return p ? path.resolve(path.dirname(specsReadme), decodeURIComponent(p)) : "";
        }),
    );
    for (const absPath of mdFiles) {
      const rel = toPosix(path.relative(repoRoot, absPath));
      if (!rel.startsWith("docs/specs/") || rel === "docs/specs/README.md") continue;
      if (!specsTargets.has(absPath)) {
        errors.push(`docs/specs/README.md is missing index link to ${rel}`);
      }
    }
  }

  // 3. Mermaid parse + render check
  const mermaidBlocks = [];
  for (const absPath of mdFiles) {
    const rel = toPosix(path.relative(repoRoot, absPath));
    const blocks = extractMermaidBlocks(fs.readFileSync(absPath, "utf8"));
    for (const b of blocks) {
      mermaidBlocks.push({ file: rel, ...b });
    }
  }

  const mermaidEnv = await resolveMermaidAndJsdom();
  if (!mermaidEnv) {
    if (requireMermaid) {
      errors.push(
        "Mermaid 11.17.2 + JSDOM not found (set MERMAID_NODE_MODULES or NODE_PATH, or re-run without --require-mermaid)",
      );
    } else {
      console.log(
        `[lint-docs] Mermaid runtime not found; skipped render of ${mermaidBlocks.length} diagram(s) (pass --require-mermaid with MERMAID_NODE_MODULES to enforce).`,
      );
    }
  } else {
    const { mermaid, source } = mermaidEnv;

    mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });

    for (let i = 0; i < mermaidBlocks.length; i++) {
      const { file, startLine, code } = mermaidBlocks[i];
      try {
        await mermaid.parse(code);
        const { svg } = await mermaid.render(`mmd_${i}`, code);
        if (!svg || !svg.includes("<svg")) {
          errors.push(`${file}:${startLine}: Mermaid render produced empty SVG`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`${file}:${startLine}: Mermaid parse/render failed: ${msg}`);
      }
    }
    console.log(
      `[lint-docs] Verified ${mermaidBlocks.length} Mermaid diagram(s) via ${source}.`,
    );
  }

  if (errors.length > 0) {
    console.error(`[lint-docs] FAILED with ${errors.length} error(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `[lint-docs] PASS: checked ${mdFiles.length} Markdown file(s), index coverage complete, 0 broken links/anchors.`,
  );
}

main().catch((err) => {
  console.error("[lint-docs] Unexpected error:", err);
  process.exit(1);
});
