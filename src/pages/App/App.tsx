import { useMemo, useState } from 'react';
import { DocxPreview } from '../../components/DocxPreview';

export function App() {
  const [file, setFile] = useState<File | null>(null);

  const fileBlob = useMemo(() => (file ? new Blob([file], { type: file.type }) : null), [file]);

  return (
    <div style={{ padding: 24, fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }}>
      <h1>DOCX Web Previewer (Scaffold)</h1>
      <p>Upload a DOCX file to preview. Implement parsing/rendering phase-by-phase in Cursor.</p>

      <input
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />

      <div style={{ marginTop: 16, border: '1px solid #ddd', borderRadius: 8, padding: 12 }}>
        {fileBlob ? <DocxPreview fileBlob={fileBlob} /> : <div>Select a .docx file.</div>}
      </div>
    </div>
  );
}
