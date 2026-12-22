// Equivalent of remark-breaks: a single newline inside a text node becomes a hard
// break, so the coach's one-line-per-item replies keep their line structure.
// Code blocks and inline code carry their value without children, so they stay untouched.
export default function remarkLineBreaks() {
  return (tree) => {
    const walk = (node) => {
      if (!Array.isArray(node.children)) return;

      const next = [];
      for (const child of node.children) {
        if (child.type === "text" && child.value.includes("\n")) {
          child.value.split("\n").forEach((part, index) => {
            if (index > 0) next.push({ type: "break" });
            if (part) next.push({ type: "text", value: part });
          });
          continue;
        }
        walk(child);
        next.push(child);
      }
      node.children = next;
    };

    walk(tree);
  };
}