import { readFile } from 'fs/promises';
import path from 'path';
import { loadDocxArrayBuffer } from '../core/loadDocx';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

async function loadFixtureBytes() {
  const filePath = path.resolve(process.cwd(), 'src/__tests__/fixtures/Legal_Sign_Disclosure.docx');
  return await readFile(filePath);
}

describe('loadDocxArrayBuffer', () => {
  it('loads from Blob', async () => {
    const bytes = await loadFixtureBytes();
    const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const blob = new Blob([arrayBuffer], { type: DOCX_MIME });
    (blob as Blob & { arrayBuffer: () => Promise<ArrayBuffer> }).arrayBuffer = async () => arrayBuffer;
    const ab = await loadDocxArrayBuffer({ fileBlob: blob });
    expect(ab.byteLength).toBeGreaterThan(0);
  });

  it('loads from fileUrl (fixture)', async () => {
    const bytes = await loadFixtureBytes();
    const fetchMock = vi.fn(async () => {
      return new Response(bytes, {
        headers: { 'content-type': DOCX_MIME },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const fileUrl = 'https://example.test/Legal_Sign_Disclosure.docx';
    const ab = await loadDocxArrayBuffer({ fileUrl });
    expect(ab.byteLength).toBeGreaterThan(0);

    vi.unstubAllGlobals();
  });

  it('rejects non-docx MIME for Blob', async () => {
    const blob = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], {
      type: 'text/plain',
    });
    await expect(loadDocxArrayBuffer({ fileBlob: blob })).rejects.toThrow(/Unsupported MIME/);
  });

  it('rejects invalid signature for Blob', async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3, 4])], {
      type: DOCX_MIME,
    });
    await expect(loadDocxArrayBuffer({ fileBlob: blob })).rejects.toThrow(/Invalid DOCX signature/);
  });
});
