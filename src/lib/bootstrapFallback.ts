export function renderBootstrapFallback(
  rootEl: HTMLElement,
  reloadHref?: string,
): void {
  const doc = rootEl.ownerDocument;
  rootEl.textContent = '';

  const main = doc.createElement('main');
  main.setAttribute('role', 'alert');
  main.style.maxWidth = '36rem';
  main.style.margin = '4rem auto';
  main.style.padding = '1.5rem';
  main.style.fontFamily = 'system-ui, -apple-system, sans-serif';
  main.style.lineHeight = '1.6';

  const heading = doc.createElement('h1');
  heading.textContent = 'File Station could not start';
  heading.style.fontSize = '1.5rem';
  heading.style.fontWeight = '700';
  heading.style.marginBottom = '0.75rem';

  const message = doc.createElement('p');
  message.textContent =
    'A required application resource failed to load. Reload the page to try again.';
  message.style.marginBottom = '1.25rem';

  const reloadLink = doc.createElement('a');
  reloadLink.href =
    reloadHref ?? (typeof window !== 'undefined' ? window.location.href : './');
  reloadLink.textContent = 'Reload page';
  reloadLink.style.display = 'inline-block';
  reloadLink.style.padding = '0.625rem 1.25rem';
  reloadLink.style.borderRadius = '0.5rem';
  reloadLink.style.backgroundColor = '#be123c';
  reloadLink.style.color = '#ffffff';
  reloadLink.style.fontWeight = '600';
  reloadLink.style.textDecoration = 'none';

  main.append(heading, message, reloadLink);
  rootEl.append(main);
}
