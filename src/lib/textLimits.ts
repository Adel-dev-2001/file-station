export const TEXT_TOOL_LIMITS = {
  maxInputChars: 5 * 1024 * 1024,
  // Browser native <textarea> layout can pause on multi-megabyte single-line strings (especially in WebKit).
  largeInputWarningChars: 1_000_000,
  // Rendering multi-megabyte strings into a wrapping DOM block freezes main-thread layout.
  maxDisplayChars: 100_000,
} as const;

export interface DisplayPreview {
  displayText: string;
  isTruncated: boolean;
  totalChars: number;
  displayedChars: number;
}

export function isWithinTextInputLimit(
  input: string,
  maxChars: number = TEXT_TOOL_LIMITS.maxInputChars,
): boolean {
  return input.length <= maxChars;
}

export function isLargeTextInput(
  input: string,
  warningChars: number = TEXT_TOOL_LIMITS.largeInputWarningChars,
  maxChars: number = TEXT_TOOL_LIMITS.maxInputChars,
): boolean {
  return input.length > warningChars && input.length <= maxChars;
}

export function getDisplayPreview(
  output: string,
  maxChars: number = TEXT_TOOL_LIMITS.maxDisplayChars,
): DisplayPreview {
  if (output.length <= maxChars) {
    return {
      displayText: output,
      isTruncated: false,
      totalChars: output.length,
      displayedChars: output.length,
    };
  }

  return {
    displayText: output.slice(0, maxChars),
    isTruncated: true,
    totalChars: output.length,
    displayedChars: maxChars,
  };
}
