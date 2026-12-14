export interface ClipboardEnv {
  clipboard?: Pick<Clipboard, 'writeText'> | null;
  document?: Pick<Document, 'createElement' | 'body' | 'execCommand'> | null;
}

/**
 * Copies text via the async Clipboard API when available, falling back to
 * document.execCommand('copy'). Returns true only when the copy actually succeeded.
 */
export async function copyTextToClipboard(
  text: string,
  env?: ClipboardEnv,
): Promise<boolean> {
  if (!text) {
    return false;
  }

  const clipboard =
    env && 'clipboard' in env
      ? env.clipboard
      : typeof navigator !== 'undefined'
        ? navigator.clipboard
        : undefined;

  if (clipboard && typeof clipboard.writeText === 'function') {
    try {
      await clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  const doc =
    env && 'document' in env
      ? env.document
      : typeof document !== 'undefined'
        ? document
        : undefined;

  if (!doc || !doc.body || typeof doc.execCommand !== 'function') {
    return false;
  }

  const textArea = doc.createElement('textarea');
  textArea.value = text;
  textArea.setAttribute('readonly', '');
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  doc.body.appendChild(textArea);
  textArea.select();

  try {
    return Boolean(doc.execCommand('copy'));
  } catch {
    return false;
  } finally {
    doc.body.removeChild(textArea);
  }
}
