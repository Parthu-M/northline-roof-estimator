import type { ConfigQuestion } from "@/types/config";

function humanizeKey(key: string) {
  return key.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function createAnswerSnapshot(
  answers: Record<string, unknown>,
  questions: ConfigQuestion[] = [],
) {
  return Object.entries(answers).map(([key, value]) => {
    const question = questions.find((item) => item.key === key);
    const option = question?.options?.find((item) => item.value === String(value));
    return {
      key,
      label: question?.label ?? humanizeKey(key),
      value,
      display_value: option?.label ?? String(value),
    };
  });
}
