import { readFile } from 'fs/promises';
import path from 'path';
import { fireEvent, render, screen } from '@testing-library/react';
import { DocxPreview } from '../components/DocxPreview';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

vi.mock('../core/parseDocx', () => ({
  parseDocxToHtml: vi.fn(async () => ({
    html: '<p>Alpha beta alpha.</p><p>Alpha</p><p>Mock parsed HTML</p>',
  })),
}));

vi.mock('../core/sanitizeHtml', () => ({
  sanitizeHtml: (html: string) => html,
}));

async function loadFixtureBytes() {
  const filePath = path.resolve(process.cwd(), 'src/__tests__/fixtures/Legal_Sign_Disclosure.docx');
  return await readFile(filePath);
}

describe('DocxPreview (scaffold)', () => {
  it('renders loading then ready placeholder', async () => {
    const bytes = await loadFixtureBytes();
    const fetchMock = vi.fn(async () => {
      return new Response(bytes, {
        headers: { 'content-type': DOCX_MIME },
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    const fileUrl = 'https://example.test/Legal_Sign_Disclosure.docx';

    render(<DocxPreview fileUrl={fileUrl} />);

    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
    expect(await screen.findByText(/Mock parsed HTML/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Zoom/i)).toBeInTheDocument();
    expect(screen.getByText(/Pages:/i)).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('retries when fileUrl load fails', async () => {
    const bytes = await loadFixtureBytes();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('nope', { status: 500 }))
      .mockResolvedValueOnce(
        new Response(bytes, {
          headers: { 'content-type': DOCX_MIME },
        }),
      );

    vi.stubGlobal('fetch', fetchMock);
    const fileUrl = 'https://example.test/Legal_Sign_Disclosure.docx';

    render(<DocxPreview fileUrl={fileUrl} />);

    expect(await screen.findByText(/Failed to fetch DOCX/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    expect(await screen.findByText(/Mock parsed HTML/i)).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('renders error for invalid MIME', async () => {
    const blob = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], {
      type: 'text/plain',
    });

    render(<DocxPreview fileBlob={blob} />);

    expect(await screen.findByText(/Unsupported MIME/i)).toBeInTheDocument();
  });

  it('highlights search results and navigates', async () => {
    const bytes = await loadFixtureBytes();
    const fetchMock = vi.fn(async () => {
      return new Response(bytes, {
        headers: { 'content-type': DOCX_MIME },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<DocxPreview fileUrl="https://example.test/Legal_Sign_Disclosure.docx" />);

    await screen.findByText(/Mock parsed HTML/i);

    const input = screen.getByPlaceholderText(/Search/i);
    fireEvent.change(input, { target: { value: 'alpha' } });

    const highlights = document.querySelectorAll('mark[data-docx-search="true"]');
    expect(highlights.length).toBe(3);
    expect(screen.getByText('1/3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText('2/3')).toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});
