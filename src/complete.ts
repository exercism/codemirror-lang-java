import {NodeWeakMap, SyntaxNodeRef, SyntaxNode, IterMode} from "@lezer/common"
import {Completion, CompletionSource, CompletionContext} from "@codemirror/autocomplete"
import {syntaxTree} from "@codemirror/language"
import {Text} from "@codemirror/state"

// A name found in a scope. Local variables only exist after their
// declaration, so they carry the position where they become visible.
// Class members and parameters can be used anywhere in their scope.
type ScopedName = {completion: Completion, after: number}

const cache = new NodeWeakMap<readonly ScopedName[]>()

const ScopeNodes = new Set([
  "Program",
  "ClassDeclaration", "InterfaceDeclaration", "EnumDeclaration", "RecordDeclaration",
  "ClassBody", "InterfaceBody", "EnumBody", "RecordBody", "AnnotationTypeBody",
  "MethodDeclaration", "ConstructorDeclaration", "ConstructorBody",
  "Block", "SwitchBlock", "LambdaExpression",
  "ForStatement", "EnhancedForStatement", "CatchClause", "TryWithResourcesStatement"
])

type Define = (node: SyntaxNode, type: string, after?: number) => void

function child(node: SyntaxNode, name: string) {
  let found: SyntaxNode[] = []
  for (let cur = node.firstChild; cur; cur = cur.nextSibling) if (cur.name == name) found.push(cur)
  return found
}

// Defines the declaration's own name. The declaration is a scope of
// its own, so the walk stops here and its contents are gathered when
// the cursor is inside it.
function named(type: string) {
  return (node: SyntaxNode, def: Define) => {
    for (let d of child(node, "Definition")) def(d, type)
    return true
  }
}

// Defines each name in `int a = 1, b;`. With `ordered`, the names
// only appear after their declarator.
function declarators(type: string, ordered: boolean) {
  return (node: SyntaxNode, def: Define) => {
    for (let decl of child(node, "VariableDeclarator"))
      for (let d of child(decl, "Definition")) def(d, type, ordered ? decl.to : -1)
    return true
  }
}

function parameter(node: SyntaxNode, def: Define) {
  for (let d of child(node, "Definition")) def(d, "variable")
  for (let decl of child(node, "VariableDeclarator"))
    for (let d of child(decl, "Definition")) def(d, "variable")
  return true
}

const gatherCompletions: {
  [node: string]: (node: SyntaxNode, def: Define) => void | boolean
} = {
  ClassDeclaration: named("class"),
  InterfaceDeclaration: named("interface"),
  EnumDeclaration: named("enum"),
  RecordDeclaration: named("class"),
  RecordComponent: named("property"),
  CompactConstructorDeclaration: () => true,
  AnnotationTypeDeclaration: () => true,
  MethodDeclaration: named("method"),
  ConstructorDeclaration: () => true,
  EnumConstant: named("constant"),
  TypeParameter: named("type"),
  FieldDeclaration: declarators("property", false),
  ConstantDeclaration: declarators("constant", false),
  LocalVariableDeclaration: declarators("variable", true),
  FormalParameter: parameter,
  SpreadParameter: parameter,
  CatchFormalParameter: parameter,
  Resource: parameter,
  // The variable of `for (String s : list)`. A classic for loop's
  // ForSpec holds a LocalVariableDeclaration, which the walk finds next.
  ForSpec: (node, def) => { for (let d of child(node, "Definition")) def(d, "variable") },
  InferredParameters: parameter,
  // `o instanceof String s` defines `s` from there on.
  TypePattern: (node, def) => {
    for (let d of child(node, "Definition")) def(d, "variable", node.to)
    return true
  },
  __proto__: null as any
}

function getScope(doc: Text, node: SyntaxNode) {
  let cached = cache.get(node)
  if (cached) return cached

  let names: ScopedName[] = [], top = true
  let def: Define = (node, type, after = -1) => {
    names.push({completion: {label: doc.sliceString(node.from, node.to), type}, after})
  }
  // A lambda's single parameter (`x -> x + 1`) is a bare Definition.
  if (node.name == "LambdaExpression") for (let d of child(node, "Definition")) def(d, "variable")

  node.cursor(IterMode.IncludeAnonymous).iterate(cur => {
    if (top) {
      top = false
    } else if (cur.name) {
      let gather = gatherCompletions[cur.name]
      if (gather && gather(cur.node, def) || ScopeNodes.has(cur.name)) return false
    } else if (cur.to - cur.from > 8192) {
      // Allow caching for bigger internal nodes
      for (let c of getScope(doc, cur.node)) names.push(c)
      return false
    }
  })
  cache.set(node, names)
  return names
}

const Identifier = /^[\w$\xa1-\uffff][\w$\d\xa1-\uffff]*$/

export const dontComplete = [
  "StringLiteral", "CharacterLiteral", "TextBlock", "LineComment", "BlockComment",
  "Definition", "Label", ".", "::"
]

// `foo.bar|` or `Foo::bar|`: the name after the dot belongs to
// another object, so names from this file don't apply.
function inMemberAccess(node: SyntaxNode) {
  let prev = node.prevSibling
  return !!prev && (prev.name == "." || prev.name == "::")
}

// While someone types the type of a new field (`class A { Str| }`),
// the parser reads the half-typed word as the name of a constructor
// that has no parameters yet. That word is a type, so we complete it.
function isHalfTypedMember(node: SyntaxNode) {
  return node.name == "Definition" && node.parent?.name == "ConstructorDeclaration" &&
    !!node.nextSibling?.type.isError
}

// Finds the node before the cursor, and whether completion applies there.
function wordBefore(context: CompletionContext) {
  let inner = syntaxTree(context.state).resolveInner(context.pos, -1)
  let word = inner.name == "MethodName" ? inner.firstChild ?? inner : inner
  let member = inMemberAccess(word) || !!word.parent && word.parent.name == "MethodName" && inMemberAccess(word.parent)
  let skip = member || (dontComplete.indexOf(inner.name) > -1 && !isHalfTypedMember(inner))
  return {inner, word, skip}
}

/// Wraps a completion source so that it stays quiet in strings,
/// comments, new names and member names (`list.si|`).
export function ifInCode(source: CompletionSource): CompletionSource {
  return context => wordBefore(context).skip ? null : source(context)
}

/// Completion source that looks up names declared in Java code
/// (classes, methods, fields, parameters and local variables) that
/// are in scope at the cursor.
export const localCompletionSource: CompletionSource = context => {
  let {inner, word, skip} = wordBefore(context)
  if (skip) return null
  let isWord = word.name == "Identifier" || word.name == "TypeName" || isHalfTypedMember(word) ||
    word.to - word.from < 20 && Identifier.test(context.state.sliceDoc(word.from, word.to))
  if (!isWord && !context.explicit) return null
  let options: Completion[] = [], seen = new Set<string>()
  for (let pos: SyntaxNode | null = inner; pos; pos = pos.parent) {
    if (!ScopeNodes.has(pos.name)) continue
    for (let {completion, after} of getScope(context.state.doc, pos)) {
      if (after >= context.pos || seen.has(completion.label)) continue
      seen.add(completion.label)
      options.push(completion)
    }
  }
  return {
    options,
    from: isWord ? word.from : context.pos,
    validFor: Identifier
  }
}
