import {EditorState, Extension} from "@codemirror/state"
import {ensureSyntaxTree} from "@codemirror/language"
import {CompletionContext, CompletionResult, CompletionSource} from "@codemirror/autocomplete"
import {java, javaLanguage, localCompletionSource} from "@exercism/codemirror-lang-java"
import ist from "ist"

function state(doc: string, extensions: Extension) {
  let cur = doc.indexOf("|")
  doc = doc.slice(0, cur) + doc.slice(cur + 1)
  let s = EditorState.create({doc, selection: {anchor: cur}, extensions})
  // EditorState.create parses for at most 20ms, and the editor finishes
  // the parse in the background. On a busy machine the tree would stop
  // short of the cursor. Finish the parse, and apply an empty
  // transaction so that syntaxTree(state) returns the full tree.
  ensureSyntaxTree(s, doc.length, 5000)
  return {state: s.update({}).state, cur}
}

function run(source: CompletionSource, doc: string, explicit: boolean) {
  let {state: s, cur} = state(doc, javaLanguage)
  return source(new CompletionContext(s, cur, explicit)) as CompletionResult | null
}

function get(doc: string, conf: {explicit?: boolean} = {}) {
  let result = run(localCompletionSource, doc, !!conf.explicit)
  return result ? result.options.map(o => o.label).sort().join(" ") : ""
}

function getExp(doc: string) {
  return get(doc, {explicit: true})
}

// The labels offered by every source in java(), keywords and snippets included.
function getAll(doc: string) {
  let {state: s, cur} = state(doc, java())
  let labels: string[] = []
  for (let source of s.languageDataAt<CompletionSource>("autocomplete", cur)) {
    let result = source(new CompletionContext(s, cur, false)) as CompletionResult | null
    if (result) for (let o of result.options) labels.push(o.label)
  }
  return labels
}

describe("Java local completion", () => {
  it("doesn't complete from nothing unless explicit", () =>
    ist(!get("class A {\n  int x;\n  |\n}")))

  it("completes fields", () =>
    ist(getExp("class A {\n  int x, y;\n  |\n}"), "A x y"))

  it("completes classes, interfaces and enums", () =>
    ist(get("class Foo {}\ninterface Bar {}\nenum Baz { ONE }\nclass Q { F| }"), "Bar Baz Foo Q"))

  it("completes methods and parameters", () =>
    ist(get("class A {\n  int add(int a, int b) {\n    return a|\n  }\n}"), "A a add b"))

  it("completes fields declared after the method", () =>
    ist(get("class A {\n  void f() { c| }\n  private int count;\n}"), "A count f"))

  it("completes local variables after their declaration", () =>
    ist(get("class A {\n  void f() {\n    t|\n    int total = 0;\n    int max = 1;\n  }\n}"), "A f"))

  it("completes local variables declared earlier", () =>
    ist(get("class A {\n  void f() {\n    int total = 0;\n    t|\n  }\n}"), "A f total"))

  it("doesn't complete a variable inside its own declaration", () =>
    ist(get("class A {\n  void f() {\n    int total = t|\n  }\n}"), "A f"))

  it("completes from outer scopes", () =>
    ist(get("class A {\n  int field;\n  void f(int p) {\n    int a = 1;\n    if (a > 0) {\n      int b = 2;\n      x|\n    }\n  }\n}"),
        "A a b f field p"))

  it("doesn't complete from inner or sibling scopes", () =>
    ist(get("class A {\n  void f(int p) { int q = 1; }\n  void g() {\n    { int r = 2; }\n    x|\n  }\n}"), "A f g"))

  it("completes enhanced for loop variables", () =>
    ist(get("class A {\n  void f(String[] words) {\n    for (String word : words) {\n      w|\n    }\n  }\n}"), "A f word words"))

  it("completes classic for loop variables", () =>
    ist(get("class A {\n  void f() {\n    for (int i = 0; i < 3; i++) {\n      i|\n    }\n  }\n}"), "A f i"))

  it("completes lambda parameters", () =>
    ist(get("class A {\n  void f() {\n    run(x -> x|);\n    run((a, b) -> a|);\n  }\n}").split(" ").indexOf("x") > -1))

  it("completes inferred lambda parameters", () =>
    ist(get("class A {\n  void f() {\n    run((a, b) -> a|);\n  }\n}"), "A a b f"))

  it("completes catch parameters", () =>
    ist(get("class A {\n  void f() {\n    try {} catch (Exception e) {\n      e|\n    }\n  }\n}"), "A e f"))

  it("completes try resources", () =>
    ist(get("class A {\n  void f() {\n    try (var in = open()) {\n      i|\n    }\n  }\n}"), "A f in"))

  it("completes enum constants", () =>
    ist(get("enum Color {\n  RED, GREEN;\n  boolean warm() { return this == R|; }\n}"), "Color GREEN RED warm"))

  it("completes type parameters", () =>
    ist(get("class Box<T> {\n  T value;\n  <U> U map(U u) { return u|; }\n}"), "Box T U map u value"))

  it("completes constructor parameters", () =>
    ist(get("class A {\n  private final int n;\n  A(int size) {\n    this.n = s|;\n  }\n}"), "A n size"))

  it("completes nested classes", () =>
    ist(get("class A {\n  static class Node { int v; }\n  void f() { N| }\n}"), "A Node f"))

  it("completes records and their components", () =>
    ist(get("record Point(int x, int y) {\n  int sum() { return x| }\n}"), "Point sum x y"))

  it("completes pattern variables", () =>
    ist(get("class A {\n  int f(Object o) {\n    if (o instanceof String s) return s|;\n  }\n}"), "A f o s"))

  it("doesn't complete after a dot", () =>
    ist(get("class A {\n  int size;\n  void f(A o) { o.s| }\n}"), ""))

  it("doesn't complete in strings or comments", () => {
    ist(get("class A {\n  int size;\n  String s = \"s|\";\n}"), "")
    ist(get("class A {\n  int size;\n  // s|\n}"), "")
  })
})

describe("Java completion", () => {
  it("offers keywords and built-in classes", () => {
    let labels = getAll("class A {\n  void f() {\n    S|\n  }\n}")
    for (let name of ["String", "StringBuilder", "System", "Set", "return", "int", "for"])
      ist(labels.indexOf(name) > -1)
  })

  it("offers snippets", () => {
    let labels = getAll("class A {\n  void f() {\n    f|\n  }\n}")
    ist(labels.filter(l => l == "for").length > 1)
  })

  it("offers nothing after a dot", () =>
    ist(getAll("class A {\n  void f(String s) {\n    s.le|\n  }\n}").length, 0))

  it("offers nothing in strings", () =>
    ist(getAll("class A {\n  String s = \"S|\";\n}").length, 0))
})
