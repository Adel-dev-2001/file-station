import { describe, expect, it } from 'vitest';

import { renderBootstrapFallback } from '@/lib/bootstrapFallback';

interface FakeNode {
  tagName: string;
  textContent: string;
  href?: string;
  attributes: Record<string, string>;
  style: Record<string, string>;
  children: FakeNode[];
  setAttribute: (name: string, value: string) => void;
  append: (...nodes: FakeNode[]) => void;
}

function createFakeElement(tagName: string): FakeNode {
  const node: FakeNode = {
    tagName: tagName.toUpperCase(),
    textContent: '',
    attributes: {},
    style: {},
    children: [],
    setAttribute(name, value) {
      node.attributes[name] = value;
    },
    append(...nodes) {
      node.children.push(...nodes);
    },
  };
  return node;
}

describe('renderBootstrapFallback', () => {
  it('renders an alert landmark with a heading, explanation, and reload link', () => {
    const root = createFakeElement('div') as FakeNode & {
      ownerDocument: { createElement: (tag: string) => FakeNode };
    };
    root.textContent = 'stale';
    root.ownerDocument = { createElement: createFakeElement };

    renderBootstrapFallback(
      root as unknown as HTMLElement,
      'https://example.test/file-station/?lng=ar',
    );

    expect(root.textContent).toBe('');
    expect(root.children).toHaveLength(1);

    const main = root.children[0];
    expect(main.tagName).toBe('MAIN');
    expect(main.attributes.role).toBe('alert');
    expect(main.children.map((c) => c.tagName)).toEqual(['H1', 'P', 'A']);
    expect(main.children[0].textContent).toContain('File Station');
    expect(main.children[2].href).toBe(
      'https://example.test/file-station/?lng=ar',
    );
    expect(main.children[2].textContent).toBe('Reload page');
  });
});
