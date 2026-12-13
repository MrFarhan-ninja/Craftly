import { parse } from "@babel/parser";
import traverse from "@babel/traverse";

interface FunctionInfo {
  name: string;
  startLine: number;
  endLine: number;
  code: string;
}

export function analyzeCode(
  sourceCode: string,
  functionNames?: string[]
): FunctionInfo[] {

  const ast = parse(sourceCode, {
    sourceType: "unambiguous",
    plugins: ["jsx", "typescript"],
  });

  const functions: FunctionInfo[] = [];

  traverse(ast, {
    FunctionDeclaration(path) {
      const name = path.node.id?.name;

      if (!name || !path.node.loc) return;

      if (
        functionNames?.length &&
        !functionNames.includes(name)
      ) {
        return;
      }

      functions.push({
        name,
        startLine: path.node.loc.start.line,
        endLine: path.node.loc.end.line,
        code: sourceCode.slice(
          path.node.start!,
          path.node.end!
        ),
      });
    },

    VariableDeclarator(path) {
      const init = path.node.init;

      if (
        !init ||
        !path.node.loc ||
        (init.type !== "ArrowFunctionExpression" &&
          init.type !== "FunctionExpression")
      ) {
        return;
      }

      const name =
        path.node.id.type === "Identifier"
          ? path.node.id.name
          : null;

      if (!name) return;

      if (
        functionNames?.length &&
        !functionNames.includes(name)
      ) {
        return;
      }

      functions.push({
        name,
        startLine: path.node.loc.start.line,
        endLine: path.node.loc.end.line,
        code: sourceCode.slice(
          path.node.start!,
          path.node.end!
        ),
      });
    },
  });

  return functions;
}