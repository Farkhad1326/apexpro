import DOMPurify from "dompurify";

const SANITIZE_CONFIG = {
  ALLOWED_TAGS: [
    "p",
    "br",
    "hr",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "sub",
    "sup",
    "mark",
    "ul",
    "ol",
    "li",
    "blockquote",
    "code",
    "pre",
    "span",
    "div",
    "figure",
    "figcaption",
    "a",
    "img",
    "table",
    "caption",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "th",
    "td",
  ],
  ALLOWED_ATTR: [
    "href",
    "target",
    "rel",
    "src",
    "alt",
    "title",
    "width",
    "height",
    "loading",
    "colspan",
    "rowspan",
    "scope",
    "start",
  ],
  ALLOW_DATA_ATTR: false,
  FORBID_TAGS: [
    "script",
    "style",
    "iframe",
    "object",
    "embed",
    "form",
    "input",
    "button",
  ],
};

if (typeof DOMPurify.addHook === "function") {
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A") {
      const target = node.getAttribute("target");
      if (target === "_blank") {
        node.setAttribute("rel", "noopener noreferrer");
      } else if (target !== null && target !== "_self") {
        node.removeAttribute("target");
      }
    } else if (node.tagName === "IMG") {
      const src = node.getAttribute("src");
      if (src !== null && src.trim().toLowerCase().startsWith("data:")) {
        node.removeAttribute("src");
      }
    }
  });
}

export function sanitizeHtml(html) {
  return DOMPurify.sanitize(String(html ?? ""), SANITIZE_CONFIG);
}
