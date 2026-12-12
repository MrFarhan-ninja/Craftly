// update by Alpha: provide the nested tree structure used by the code explorer.
export { cn } from "cn"

export type TreeItem = string | [string, ...TreeItem[]];

export function convertFilesToTreeItems(files: Record<string, string>): TreeItem[] {
  const root: Record<string, unknown> = {};

  for (const filePath of Object.keys(files)) {
    const segments = filePath.split("/").filter(Boolean);
    let current = root;

    for (const [index, segment] of segments.entries()) {
      const isFile = index === segments.length - 1;
      if (isFile) {
        current[segment] = null;
      } else {
        const existing = current[segment];
        if (!existing || typeof existing !== "object") current[segment] = {};
        current = current[segment] as Record<string, unknown>;
      }
    }
  }

  const toItems = (branch: Record<string, unknown>): TreeItem[] =>
    Object.entries(branch)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, value]) =>
        value && typeof value === "object"
          ? [name, ...toItems(value as Record<string, unknown>)]
          : name
      );

  return toItems(root);
}
