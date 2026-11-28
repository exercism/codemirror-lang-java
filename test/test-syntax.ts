import {javaLanguage} from "@exercism/codemirror-lang-java"
import ist from "ist"

// Parses the code and returns the text of the first error node, or
// null if the code parses cleanly.
function firstError(code: string) {
  let error: string | null = null
  javaLanguage.parser.parse(code).iterate({
    enter(node) {
      if (error == null && node.type.isError) error = code.slice(node.from, node.to + 10) || "<end>"
    }
  })
  return error
}

function parses(code: string) {
  ist(firstError(code), null)
}

describe("Java syntax", () => {
  it("parses nested generic types", () =>
    parses(`class A {
  private final Map<String, List<String>> groups = new HashMap<>();
  Map<Integer, Map<String, List<Long>>> deeper;
}`))

  it("parses records", () =>
    parses(`record Point(int x, int y) {
  Point {
    if (x < 0) throw new IllegalArgumentException();
  }
}`))

  it("parses enums with constructors and methods", () =>
    parses(`enum Planet {
  MERCURY(3.303e+23), EARTH(5.976e+24);
  private final double mass;
  Planet(double mass) { this.mass = mass; }
  double mass() { return mass; }
}`))

  it("parses lambdas and method references", () =>
    parses(`class A {
  int sum(List<Integer> xs) {
    return xs.stream().filter(x -> x > 0).mapToInt(Integer::intValue).sum();
  }
}`))

  it("parses pattern matching instanceof", () =>
    parses(`class A {
  boolean f(Object o) { return o instanceof String s && !s.isEmpty(); }
}`))

  it("parses text blocks", () =>
    parses(`class A {
  String s = """
      Hello
      """;
}`))

  it("parses switch expressions and yield", () =>
    parses(`class A {
  String f(int n) {
    return switch (n) {
      case 1 -> "one";
      default -> { yield "many"; }
    };
  }
}`))

  it("parses module declaration words as names", () =>
    parses(`class A {
  boolean f(List<Integer> to) { int with = 1; return to.isEmpty(); }
}`))

  it("parses switch statement rules", () =>
    parses(`class A {
  void f(int n) {
    switch (n) {
      case 1 -> System.out.println("one");
      default -> System.out.println("many");
    }
  }
}`))
})
