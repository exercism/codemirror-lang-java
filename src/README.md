<!-- NOTE: README.md is generated from src/README.md -->

# @exercism/codemirror-lang-java

This is Exercism's fork of
[@codemirror/lang-java](https://code.haverbeke.berlin/codemirror/lang-java).
It powers the Java editor on [exercism.org](https://exercism.org).
Our changes live on the `exercism` branch. The `main` branch follows upstream.

The fork adds autocomplete to the upstream package:

- Java keywords, literals and primitive types.
- Common classes from `java.lang`, `java.util`, `java.util.stream` and `java.util.function`.
- Snippets for `main`, methods, classes, interfaces, enums, records, `if`, the loops, `switch`, `try` and `throw`.
- Names declared in the file that are in scope at the cursor: classes, methods, fields, enum constants, record components, type parameters, parameters, local variables, loop and catch variables, lambda parameters and pattern variables. A local variable is offered only after its declaration.

Completion offers nothing in strings and comments, while you type a new name, and after a `.` or `::`.

The package uses Exercism's fork of the grammar, `@exercism/lezer-java`, in place of `@lezer/java`. The fork parses nested generics (`Map<String, List<String>>`) and lets `to`, `with` and the other module declaration words be used as names.

To build and test it, run `npm install` and then `npm test`. The grammar is a local dependency for now, so it needs a built checkout of `@exercism/lezer-java` next to this one. The `.npmrc` makes npm copy it in, so after a change to the grammar, run `npm install` again.

The upstream README follows.

## @codemirror/lang-java [![NPM version](https://img.shields.io/npm/v/@codemirror/lang-java.svg)](https://www.npmjs.org/package/@codemirror/lang-java)

[ [**WEBSITE**](https://codemirror.net/) | [**ISSUES**](https://code.haverbeke.berlin/codemirror/dev/issues) | [**FORUM**](https://discuss.codemirror.net/c/next/) | [**CHANGELOG**](https://code.haverbeke.berlin/codemirror/lang-java/src/branch/main/CHANGELOG.md) ]

This package implements Java language support for the
[CodeMirror](https://codemirror.net/) code editor.

The [project page](https://codemirror.net/) has more information, a
number of [examples](https://codemirror.net/examples/) and the
[documentation](https://codemirror.net/docs/).

This code is released under an
[MIT license](https://code.haverbeke.berlin/codemirror/lang-java/tree/main/LICENSE).

We aim to be an inclusive, welcoming community. To make that explicit,
we have a [code of
conduct](http://contributor-covenant.org/version/1/1/0/) that applies
to communication around the project.

## Usage

```javascript
import {EditorView, basicSetup} from "codemirror"
import {java} from "@exercism/codemirror-lang-java"

const view = new EditorView({
  parent: document.body,
  doc: `public static void main(String[] args) {}`,
  extensions: [basicSetup, java()]
})
```

## API Reference

@java

@javaLanguage

@snippets

@builtins

@localCompletionSource
