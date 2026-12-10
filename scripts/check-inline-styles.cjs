const ts = require("typescript");

const tokenReference = /^var\((--[\w-]+)\)$/;
const layoutKeywords = new Set(["auto", "inherit", "initial", "none", "unset", "currentColor"]);

function unwrap(node) {
  while (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) {
    node = node.expression;
  }
  return node;
}

function checkInlineStyles(file, source, tokens) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const violations = [];

  function report(node, message) {
    const { line } = tree.getLineAndCharacterOfPosition(node.getStart(tree));
    violations.push(`${file}:${line + 1}: ${message}`);
  }

  function checkAttribute(node) {
    const attribute = node.initializer;
    const value = attribute && ts.isJsxExpression(attribute) && attribute.expression;
    const object = value && unwrap(value);
    if (!object || !ts.isObjectLiteralExpression(object)) {
      report(node, "Use a CSS class or an inline object with token references.");
      return;
    }

    for (const property of object.properties) {
      if (!ts.isPropertyAssignment(property)) {
        report(property, "Specify inline CSS properties and token references explicitly.");
        continue;
      }

      const name = ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)
        ? property.name.text
        : undefined;
      const initializer = unwrap(property.initializer);
      if (file === "packages/widgets/GalleryClient.tsx" && name === "--gallery-offset"
        && ts.isTemplateExpression(initializer) && initializer.head.text === ""
        && initializer.templateSpans.length === 1 && initializer.templateSpans[0].literal.text === "px") continue;

      const text = ts.isStringLiteralLike(initializer) ? initializer.text : "";
      const token = tokenReference.exec(text)?.[1];
      if (name && !name.startsWith("--") && (tokens.has(token) || layoutKeywords.has(text))) continue;
      report(property, `Use a CSS token in inline style ${name ?? property.name.getText(tree)}.`);
    }
  }

  function visit(node) {
    if (ts.isJsxAttribute(node) && node.name.getText(tree) === "style") checkAttribute(node);
    ts.forEachChild(node, visit);
  }

  visit(tree);
  return violations;
}

module.exports = { checkInlineStyles };
