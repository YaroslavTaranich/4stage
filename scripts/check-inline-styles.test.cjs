const assert = require("node:assert/strict");
const test = require("node:test");
const { checkInlineStyles } = require("./check-inline-styles.cjs");

const tokens = new Set(["--space-16", "--accent"]);

test("rejects inline literals, unknown tokens and opaque style objects", () => {
  const result = checkInlineStyles("example.tsx", [
    "const Block = () => <div style={{",
    '  padding: 37, color: "#123456", borderColor: "var(--unknown)",',
    "}} />;",
    "const Other = () => <div style={dynamicStyle} />;",
  ].join("\n"), tokens);

  assert.deepEqual(result, [
    "example.tsx:2: Use a CSS token in inline style padding.",
    "example.tsx:2: Use a CSS token in inline style color.",
    "example.tsx:2: Use a CSS token in inline style borderColor.",
    "example.tsx:4: Use a CSS class or an inline object with token references.",
  ]);
});

test("accepts known CSS variables and an approved gallery drag offset", () => {
  assert.deepEqual(checkInlineStyles("example.tsx",
    'const Block = () => <div style={{ padding: "var(--space-16)", color: "var(--accent)" }} />;',
    tokens), []);
  const gallery = 'const Block = () => <div style={{ "--gallery-offset": `${offset}px` } as CSSProperties} />;';
  assert.deepEqual(checkInlineStyles("packages/widgets/GalleryClient.tsx", gallery, tokens), []);
  assert.equal(checkInlineStyles("example.tsx", gallery, tokens).length, 1);
  assert.equal(checkInlineStyles("example.tsx",
    'const Block = () => <div style={{ "--local": "var(--accent)" }} />;', tokens).length, 1);
});
