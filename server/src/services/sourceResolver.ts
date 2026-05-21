export interface SourceCandidate {
  id: string;
  title: string;
}

export function resolveSourceNodeIds(
  nodes: SourceCandidate[],
  sourceHints: string[]
): string[] {
  const resolvedIds: string[] = [];

  for (const hint of sourceHints) {
    const normalizedHint = hint.trim().toLowerCase();

    if (!normalizedHint) {
      continue;
    }

    for (const node of nodes) {
      if (!node.title.toLowerCase().includes(normalizedHint)) {
        continue;
      }

      if (resolvedIds.includes(node.id)) {
        continue;
      }

      resolvedIds.push(node.id);
    }
  }

  return resolvedIds;
}
