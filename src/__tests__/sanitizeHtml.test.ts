import { sanitizeHtml } from '../core/sanitizeHtml';

describe('sanitizeHtml', () => {
  it('removes unsafe scripts', () => {
    const input = '<p>Safe</p><script>alert(1)</script>';
    const output = sanitizeHtml(input);
    expect(output).toContain('<p>Safe</p>');
    expect(output).not.toContain('<script>');
  });

  it('enforces safe link attributes', () => {
    const input = '<a href="https://example.com">Link</a>';
    const output = sanitizeHtml(input);
    expect(output).toContain('target="_blank"');
    expect(output).toContain('rel="noopener noreferrer"');
  });

  it('drops javascript: hrefs', () => {
    const input = '<a href="javascript:alert(1)">Bad</a>';
    const output = sanitizeHtml(input);
    expect(output).not.toContain('javascript:');
  });
});
