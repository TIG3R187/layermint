import * as csstree from "css-tree";

const AT_RULES = new Set([
  "media",
  "supports",
  "container",
  "layer",
  "keyframes",
]);
const BAD_FUNCTIONS = new Set([
  "url",
  "src",
  "image-set",
  "-webkit-image-set",
  "expression",
  "paint",
  "attr",
]);

/** Parse, inspect, and normalize CSS. Shared by the browser and local generator. */
export function validateCss(input) {
  if (typeof input !== "string" || input.length > 50000)
    throw new Error("CSS must be text under 50 KB.");
  if (/\\|<\/style|<!--/i.test(input))
    throw new Error("CSS escapes and HTML delimiters are not supported.");
  const stack = [];
  let quote = "";
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (input.slice(i, i + 2) === "/*") {
      const end = input.indexOf("*/", i + 2);
      if (end < 0) throw new Error("CSS has an unclosed comment.");
      i = end + 1;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if ("{([".includes(char)) stack.push(char);
    if (
      "})]".includes(char) &&
      stack.pop() !== { "}": "{", ")": "(", "]": "[" }[char]
    )
      throw new Error("CSS has unbalanced brackets.");
  }
  if (quote || stack.length)
    throw new Error("CSS has an unclosed string or block.");
  const ast = csstree.parse(input, {
    positions: false,
    parseCustomProperty: true,
    onParseError(error) {
      throw error;
    },
  });
  csstree.walk(ast, (node) => {
    if (node.type === "Raw")
      throw new Error("CSS contains syntax that could not be validated.");
    if (node.type === "Url")
      throw new Error("External resources and CSS URLs are disabled.");
    if (node.type === "Atrule" && !AT_RULES.has(node.name.toLowerCase()))
      throw new Error(`@${node.name} is not supported in the preview.`);
    if (node.type === "Function" && BAD_FUNCTIONS.has(node.name.toLowerCase()))
      throw new Error(`${node.name}() is not supported.`);
    if (
      node.type === "Declaration" &&
      /^(behavior|-moz-binding)$/i.test(node.property)
    )
      throw new Error("Executable CSS is disabled.");
    if (
      node.type === "AttributeSelector" &&
      !["class", "id", "data-lm-id", "aria-label"].includes(node.name.name)
    )
      throw new Error(
        "Selectors may only inspect class, id, aria-label, or the selected element ID.",
      );
  });
  return csstree.generate(ast);
}

export function inspectCss(input) {
  const css = validateCss(input);
  const rules = [];
  const ast = csstree.parse(css);
  csstree.walk(ast, {
    visit: "Rule",
    enter(node) {
      const declarations = [];
      node.block.children.forEach((item) => {
        if (item.type === "Declaration")
          declarations.push({
            property: item.property,
            value:
              csstree.generate(item.value) +
              (item.important ? " !important" : ""),
          });
      });
      rules.push({ selector: csstree.generate(node.prelude), declarations });
    },
  });
  return rules;
}
