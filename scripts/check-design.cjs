const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

const schemaFiles = [
  "apps/cms/src/blocks/pageBlocks.ts",
  "apps/cms/src/blocks/proposalBlock.ts",
];
const labels = Object.fromEntries(schemaFiles.flatMap((file) =>
  [...read(file).matchAll(/slug: "([^"]+)",\s*labels: \{ singular: "([^"]+)"/g)]
    .map(([, slug, label]) => [slug, label])
));
const labelPath = "packages/widgets/labels.json";
const JSONLabels = JSON.stringify(labels, null, 2) + "\n";

if (process.argv.includes("--write-labels")) {
  fs.writeFileSync(path.join(root, labelPath), JSONLabels);
} else if (read(labelPath) !== JSONLabels) {
  throw new Error("Block labels differ from Payload. Run yarn check:design --write-labels.");
}

if (process.argv.includes("--write-labels")) process.exit(0);

const storyDirectory = "apps/storybook/stories";
const legacyBlocks = new Set(["proposalForm"]);
for (const [slug, label] of Object.entries(labels)) {
  if (legacyBlocks.has(slug)) continue;
  const source = read(`${storyDirectory}/${slug}.stories.tsx`);
  if (!source.includes(`title: "Блоки/${label}"`)) {
    throw new Error(`Storybook title for ${slug} must match Payload: ${label}`);
  }
}

const postcss = require("postcss");
const { checkInlineStyles } = require("./check-inline-styles.cjs");
const tokenPath = "packages/ui/tokens.css";
const tokens = new Set();
postcss.parse(read(tokenPath)).walkDecls((decl) => tokens.add(decl.prop));
const violations = [];
const structuralProperties = new Set(["grid-template-columns", "grid-template-rows", "grid-column", "aspect-ratio"]);
const lengthsOrNumbers = /(?<![\w.-])-?\d+(?:\.\d+)?(?:px|rem|em|vh|vw|vmin|vmax|svh|dvh|%|ms|s|deg|fr)?(?![\w.-])/;
const colorLiterals = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|lab)\(|\b(?:black|white|transparent)\b/i;

function checkStyles(file) {
  if (/\.[jt]sx$/.test(file)) {
    violations.push(...checkInlineStyles(file, read(file), tokens));
  }
  if (file.endsWith(".css") && file !== tokenPath) {
    postcss.parse(read(file), { from: file }).walkDecls((decl) => {
      const report = (reason) => violations.push(`${file}:${decl.source.start.line}: ${reason}`);
      if (decl.prop.startsWith("--") && !tokens.has(decl.prop)) {
        report(`declare ${decl.prop} in ${tokenPath}`);
      }
      const value = decl.value.replace(/var\((--[\w-]+)\)/g, (_, token) => {
        if (!tokens.has(token) && token !== "--gallery-offset") report(`unknown token ${token}`);
        return "";
      }).replace(/"[^"]*"|'[^']*'/g, "");
      if (colorLiterals.test(value)
        || (!structuralProperties.has(decl.prop) && lengthsOrNumbers.test(value))) {
        report(`use CSS variables in ${decl.prop}`);
      }
    });
  }
}

function visit(directory) {
  for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const file = `${directory}/${entry.name}`;
    if (entry.isDirectory()) visit(file);
    else checkStyles(file);
  }
}

["apps/web", storyDirectory, "packages/ui", "packages/widgets"].forEach(visit);
if (violations.length) throw new Error(violations.join("\n"));
console.log("Payload labels and design tokens match.");
