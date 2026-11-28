import {parser} from "@exercism/lezer-java"
import {flatIndent, continuedIndent, indentNodeProp, delimitedIndent, foldNodeProp, foldInside,
        LRLanguage, LanguageSupport} from "@codemirror/language"
import {completeFromList, Completion} from "@codemirror/autocomplete"
import {snippets} from "./snippets"
import {localCompletionSource, ifInCode} from "./complete"

export {snippets, localCompletionSource}

/// A language provider based on Exercism's fork of the [Lezer Java
/// parser](https://code.haverbeke.berlin/lezer/java), extended with
/// highlighting and indentation information.
export const javaLanguage = LRLanguage.define({
  name: "java",
  parser: parser.configure({
    props: [
      indentNodeProp.add({
        IfStatement: continuedIndent({except: /^\s*({|else\b)/}),
        TryStatement: continuedIndent({except: /^\s*({|catch|finally)\b/}),
        LabeledStatement: flatIndent,
        SwitchBlock: context => {
          let after = context.textAfter, closed = /^\s*\}/.test(after), isCase = /^\s*(case|default)\b/.test(after)
          return context.baseIndent + (closed ? 0 : isCase ? 1 : 2) * context.unit
        },
        Block: delimitedIndent({closing: "}"}),
        BlockComment: () => null,
        Statement: continuedIndent({except: /^{/})
      }),
      foldNodeProp.add({
        ["Block SwitchBlock ClassBody ElementValueArrayInitializer ModuleBody EnumBody " +
         "ConstructorBody InterfaceBody ArrayInitializer"]: foldInside,
        BlockComment(tree) { return {from: tree.from + 2, to: tree.to - 2} }
      })
    ]
  }),
  languageData: {
    commentTokens: {line: "//", block: {open: "/*", close: "*/"}},
    indentOnInput: /^\s*(?:case |default:|\{|\})$/
  }
})

let kw = (type: string, detail?: string) => (label: string): Completion => detail ? {label, type, detail} : {label, type}

const keywords = ("abstract assert break case catch class continue default do else enum extends final " +
  "finally for if implements import instanceof interface native new package permits private protected " +
  "public record return sealed static strictfp super switch synchronized this throw throws transient try " +
  "var void volatile while yield").split(" ").map(kw("keyword"))

const literals = "true false null".split(" ").map(kw("constant"))

const primitives = "boolean byte char double float int long short".split(" ").map(kw("type"))

const javaLang = ("Boolean Byte Character CharSequence Class Comparable Double Enum Exception Float " +
  "Integer Iterable Long Math Number Object Record Runnable Short String StringBuilder System Thread " +
  "Throwable Void ArithmeticException ArrayIndexOutOfBoundsException ClassCastException " +
  "IllegalArgumentException IllegalStateException IndexOutOfBoundsException NullPointerException " +
  "NumberFormatException RuntimeException UnsupportedOperationException").split(" ").map(kw("class", "java.lang"))

const annotations = "Override Deprecated FunctionalInterface SuppressWarnings SafeVarargs"
  .split(" ").map(kw("type", "annotation"))

const javaUtil = ("ArrayDeque ArrayList Arrays Collection Collections Comparator Deque HashMap HashSet " +
  "Iterator LinkedHashMap LinkedHashSet LinkedList List Map Objects Optional PriorityQueue Queue Random " +
  "Scanner Set SortedMap TreeMap TreeSet").split(" ").map(kw("class", "java.util"))

const javaUtilMore = [
  ...("Collectors IntStream Stream".split(" ").map(kw("class", "java.util.stream"))),
  ...("BiFunction Consumer Function Predicate Supplier".split(" ").map(kw("interface", "java.util.function")))
]

/// Keywords, literals, primitive types and the commonly used classes
/// from `java.lang`, `java.util` and its subpackages.
export const builtins: readonly Completion[] =
  keywords.concat(literals, primitives, javaLang, annotations, javaUtil, javaUtilMore)

/// Java language support. Includes [snippet](#lang-java.snippets),
/// keyword, built-in class and local name completion.
export function java() {
  return new LanguageSupport(javaLanguage, [
    javaLanguage.data.of({
      autocomplete: ifInCode(completeFromList(snippets.concat(builtins)))
    }),
    javaLanguage.data.of({
      autocomplete: localCompletionSource
    })
  ])
}
