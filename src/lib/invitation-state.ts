export function getNoButtonLabel(
  clickCount: number,
  stages: readonly string[],
  initialLabel: string,
  laterLabel: string,
) {
  if (clickCount <= 0) return initialLabel;
  if (clickCount <= stages.length) return stages[clickCount - 1] ?? laterLabel;
  return laterLabel;
}

export function shouldRevealKitten(clickCount: number, stageCount: number) {
  return clickCount >= stageCount;
}

export function getNoFollowup(clickCount: number, stageCount: number, messages: readonly string[]) {
  if (clickCount <= stageCount || messages.length === 0) return null;
  const index = (clickCount - stageCount - 1) % messages.length;
  return messages[index] ?? null;
}
