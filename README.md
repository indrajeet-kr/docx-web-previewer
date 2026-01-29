# DOCX Web Previewer  
**Secure, Read-Only DOCX Preview for React**

A **production-ready, security-focused DOCX previewer** for React 18+ applications.  
Render Microsoft Word (`.docx`) files directly in the browser using **Blob or URL inputs**, with **no server-side conversion** and **no document persistence**.

---

## ✨ Features

- 📄 Read-only DOCX preview (client-side)
- 🔐 Enterprise-grade security posture
- ⚛️ React 18 + TypeScript
- 🌐 Input via **URL** or **Blob**
- 🧼 Sanitized HTML rendering
- 🔍 Search, zoom, and continuous scroll
- 🧪 Tests + CI with vulnerability gates

---

## 🔍 What’s Included

- Vite + React 18 + TypeScript
- `DocxPreview` component
- DOCX parsing + sanitization utilities
- Vitest + React Testing Library
- ESLint + Prettier
- GitHub Actions CI:
  - lint
  - test
  - build
  - `npm audit` (high+)
  - OSV vulnerability scan
- Dependabot for dependency updates

---

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Open the app at:

```
http://localhost:5173
```

---

## 📦 Required Dependencies

This project intentionally relies on **well-maintained, widely-used libraries**:

- **Mammoth** – DOCX → HTML conversion  
- **DOMPurify** – HTML sanitization

Install **latest stable versions** and commit the lockfile:

```bash
npm install mammoth@latest dompurify@latest
npm install -D @types/dompurify@latest
npm audit --audit-level=high
```

> ⚠️ CI will fail if high or critical vulnerabilities are detected.

---

## 📜 Available Scripts

| Command | Description |
|------|------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm test` | Run test suite |
| `npm run lint` | Lint code |
| `npm run format` | Format with Prettier |
| `npm run audit` | Security audit (high+) |

---

## 🧠 Architecture & Approach

1. **Input Handling**
   - Accepts exactly one of:
     - `fileUrl` (fetched once)
     - `fileBlob` (in-memory only)

2. **Parsing**
   - Convert DOCX → HTML using Mammoth
   - Optional Web Worker for large files

3. **Security**
   - Sanitize all HTML via DOMPurify
   - Strip scripts, unsafe attributes, and inline JS

4. **Rendering**
   - Render sanitized HTML inside a controlled container
   - No editing, no persistence

---

## 🧩 Usage in React

```tsx
import { DocxPreview } from './src/components/DocxPreview';

// Preview from a URL
<DocxPreview fileUrl="https://example.com/sample.docx" />

// Preview from a Blob (e.g. file input)
<DocxPreview fileBlob={blob} />
```

### Props

```ts
type DocxPreviewProps =
  | { fileUrl: string; fileBlob?: never }
  | { fileBlob: Blob; fileUrl?: never };
```

---

## 🔐 Security Guarantees (Non-Negotiable)

- ✅ All DOCX-derived HTML is sanitized before rendering
- ✅ No localStorage, IndexedDB, or disk persistence
- ✅ No network calls after loading the DOCX
- ✅ Only reputable, actively maintained dependencies
- ✅ CI blocks builds with high/critical vulnerabilities

This makes the previewer suitable for **legal, HR, finance, and compliance-sensitive documents**.

---

## ⚠️ Known Limitations

- Read-only preview (no editing)
- English / LTR text only
- Some Word features are not supported:
  - SmartArt
  - Charts
  - Embedded files
  - Macros
  - Custom fonts
- Page count is **estimated**, not Word-exact

---

## 🧪 Testing

The repository includes:
- Unit tests for parsing and validation
- Integration tests for Blob and URL inputs
- Real-world DOCX fixtures (legal disclosures, tables, signatures)

Use these fixtures to validate regressions after changes.

---

## 📦 Publishing / Reuse

This project can be used as:
- A standalone app
- A base for an internal document viewer
- A package extracted into a component library

Before publishing:

```bash
npm run lint
npm test
npm run build
npm run audit
```

---

## 📄 License

MIT

---

## 🤝 Contributing

Contributions should:
- Preserve the security guarantees
- Avoid feature creep
- Keep the previewer read-only
- Pass all CI and security checks