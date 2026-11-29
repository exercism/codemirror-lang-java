import {Completion, snippetCompletion as snip} from "@codemirror/autocomplete"

/// A collection of Java-related [snippets](#autocomplete.snippet).
export const snippets: readonly Completion[] = [
  snip("public static void main(String[] args) {\n\t${}\n}", {
    label: "main",
    detail: "method",
    type: "keyword"
  }),
  snip("public ${void} ${name}(${params}) {\n\t${}\n}", {
    label: "public",
    detail: "method declaration",
    type: "keyword"
  }),
  snip("private ${void} ${name}(${params}) {\n\t${}\n}", {
    label: "private",
    detail: "method declaration",
    type: "keyword"
  }),
  snip("class ${Name} {\n\t${}\n}", {
    label: "class",
    detail: "definition",
    type: "keyword"
  }),
  snip("interface ${Name} {\n\t${}\n}", {
    label: "interface",
    detail: "definition",
    type: "keyword"
  }),
  snip("enum ${Name} {\n\t${}\n}", {
    label: "enum",
    detail: "definition",
    type: "keyword"
  }),
  snip("record ${Name}(${fields}) {\n\t${}\n}", {
    label: "record",
    detail: "definition",
    type: "keyword"
  }),
  snip("if (${condition}) {\n\t${}\n}", {
    label: "if",
    detail: "block",
    type: "keyword"
  }),
  snip("if (${condition}) {\n\t${}\n} else {\n\t\n}", {
    label: "if",
    detail: "/ else block",
    type: "keyword"
  }),
  snip("for (int ${i} = 0; ${i} < ${n}; ${i}++) {\n\t${}\n}", {
    label: "for",
    detail: "loop",
    type: "keyword"
  }),
  snip("for (${var} ${item} : ${items}) {\n\t${}\n}", {
    label: "for",
    detail: "each loop",
    type: "keyword"
  }),
  snip("while (${condition}) {\n\t${}\n}", {
    label: "while",
    detail: "loop",
    type: "keyword"
  }),
  snip("do {\n\t${}\n} while (${condition});", {
    label: "do",
    detail: "loop",
    type: "keyword"
  }),
  snip("switch (${value}) {\n\tcase ${a}:\n\t\t${}\n\t\tbreak;\n\tdefault:\n\t\tbreak;\n}", {
    label: "switch",
    detail: "statement",
    type: "keyword"
  }),
  snip("try {\n\t${}\n} catch (${Exception} ${e}) {\n\t\n}", {
    label: "try",
    detail: "/ catch block",
    type: "keyword"
  }),
  snip("throw new ${IllegalArgumentException}(${message});", {
    label: "throw",
    detail: "exception",
    type: "keyword"
  }),
  snip("System.out.println(${});", {
    label: "println",
    detail: "print a line",
    type: "function"
  })
]
