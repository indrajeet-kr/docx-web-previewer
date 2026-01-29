import { useEffect, useMemo, useRef, useState } from 'react';
import type { DocxPreviewProps, DocxPreviewState } from './DocxPreview.types';
import styles from './DocxPreview.module.css';
import { loadDocxArrayBuffer } from '../../core/loadDocx';
import { parseDocxToHtml } from '../../core/parseDocx';
import { sanitizeHtml } from '../../core/sanitizeHtml';

const ZOOM_OPTIONS = [
  { id: 'fit', label: 'Fit width' },
  { id: '100', label: '100%' },
  { id: '125', label: '125%' },
  { id: '150', label: '150%' },
] as const;

const PAGE_HEIGHT_PX = 1122;
const APPROX_CHARS_PER_PAGE = 1800;

/**
 * NOTE: This is a scaffold.
 * Cursor will implement Mammoth + DOMPurify in Phase 3.
 */
export function DocxPreview(props: DocxPreviewProps) {
  const [state, setState] = useState<DocxPreviewState>({ status: 'idle' });
  const [retryCount, setRetryCount] = useState(0);
  const [zoomMode, setZoomMode] = useState<(typeof ZOOM_OPTIONS)[number]['id']>('fit');
  const [fitScale, setFitScale] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [matchCount, setMatchCount] = useState(0);
  const [activeMatchIndex, setActiveMatchIndex] = useState(-1);
  const [estimatedPages, setEstimatedPages] = useState<number | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const matchesRef = useRef<HTMLElement[]>([]);

  const inputKey = useMemo(() => {
    if ('fileUrl' in props) {
      return `url:${props.fileUrl}:retry:${retryCount}`;
    }
    return `blob:${props.fileBlob.size}:${props.fileBlob.type}`;
  }, [props, retryCount]);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      setState({ status: 'loading' });

      try {
        const arrayBuffer = await loadDocxArrayBuffer(props);

        const { html, warnings } = await parseDocxToHtml(arrayBuffer);
        const safe = sanitizeHtml(html);

        if (!cancelled) setState({ status: 'ready', html: safe, warnings });
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Unknown error';
        if (!cancelled) setState({ status: 'error', message: msg });
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [inputKey]); // stable key for url/blob changes

  const zoomScale = zoomMode === 'fit' ? fitScale : Number(zoomMode) / 100;

  useEffect(() => {
    if (state.status !== 'ready') return;
    if (zoomMode !== 'fit') return;
    if (!viewerRef.current || !contentRef.current) return;

    const computeFit = () => {
      const padding = 32;
      const availableWidth = Math.max(0, viewerRef.current!.clientWidth - padding);
      const contentWidth = contentRef.current!.scrollWidth;
      if (contentWidth > 0) {
        setFitScale(Math.min(1, availableWidth / contentWidth));
      }
    };

    computeFit();
    window.addEventListener('resize', computeFit);
    return () => window.removeEventListener('resize', computeFit);
  }, [state.status, state.status === 'ready' ? state.html : '', zoomMode]);

  useEffect(() => {
    if (state.status !== 'ready') {
      setMatchCount(0);
      setActiveMatchIndex(-1);
      matchesRef.current = [];
      return;
    }
    const root = contentRef.current;
    if (!root) return;

    root.querySelectorAll('mark[data-docx-search="true"]').forEach((node) => {
      const parent = node.parentNode;
      if (parent) parent.replaceChild(document.createTextNode(node.textContent ?? ''), node);
    });

    if (!searchQuery.trim()) {
      setMatchCount(0);
      setActiveMatchIndex(-1);
      matchesRef.current = [];
      return;
    }

    const matches: HTMLElement[] = [];
    const query = searchQuery.toLowerCase();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];

    while (walker.nextNode()) {
      textNodes.push(walker.currentNode as Text);
    }

    textNodes.forEach((node) => {
      const text = node.nodeValue ?? '';
      const lower = text.toLowerCase();
      if (!lower.includes(query)) return;

      const fragment = document.createDocumentFragment();
      let currentIndex = 0;
      let matchIndex = lower.indexOf(query, currentIndex);

      while (matchIndex !== -1) {
        const before = text.slice(currentIndex, matchIndex);
        if (before) fragment.appendChild(document.createTextNode(before));

        const mark = document.createElement('mark');
        mark.className = styles.highlight;
        mark.dataset.docxSearch = 'true';
        mark.textContent = text.slice(matchIndex, matchIndex + query.length);
        fragment.appendChild(mark);
        matches.push(mark);

        currentIndex = matchIndex + query.length;
        matchIndex = lower.indexOf(query, currentIndex);
      }

      const after = text.slice(currentIndex);
      if (after) fragment.appendChild(document.createTextNode(after));
      node.parentNode?.replaceChild(fragment, node);
    });

    matchesRef.current = matches;
    setMatchCount(matches.length);
    setActiveMatchIndex(matches.length ? 0 : -1);
  }, [state.status, state.status === 'ready' ? state.html : '', searchQuery]);

  useEffect(() => {
    const matches = matchesRef.current;
    matches.forEach((match) => match.classList.remove(styles.highlightActive));
    if (activeMatchIndex < 0 || activeMatchIndex >= matches.length) return;
    const active = matches[activeMatchIndex];
    active.classList.add(styles.highlightActive);
    if (typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [activeMatchIndex]);

  useEffect(() => {
    if (state.status !== 'ready' || !contentRef.current) {
      setEstimatedPages(null);
      return;
    }

    const computePages = () => {
      const root = contentRef.current;
      if (!root) return;
      const scaledHeight = root.scrollHeight * zoomScale;
      if (scaledHeight > 0) {
        setEstimatedPages(Math.max(1, Math.round(scaledHeight / PAGE_HEIGHT_PX)));
        return;
      }
      const textLength = root.textContent?.length ?? 0;
      if (textLength > 0) {
        setEstimatedPages(Math.max(1, Math.round(textLength / APPROX_CHARS_PER_PAGE)));
      } else {
        setEstimatedPages(null);
      }
    };

    computePages();
    window.addEventListener('resize', computePages);
    return () => window.removeEventListener('resize', computePages);
  }, [state.status, state.status === 'ready' ? state.html : '', zoomScale]);

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <strong>Preview</strong>
        <span style={{ opacity: 0.7 }}>(scaffold)</span>
        <div className={styles.controls}>
          <label>
            Zoom
            <select
              className={styles.zoomSelect}
              value={zoomMode}
              onChange={(event) => setZoomMode(event.target.value as (typeof ZOOM_OPTIONS)[number]['id'])}
            >
              {ZOOM_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            Search
            <input
              className={styles.searchInput}
              type="search"
              placeholder="Search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </label>

          <button
            type="button"
            onClick={() => setActiveMatchIndex((index) => Math.max(0, index - 1))}
            disabled={matchCount === 0}
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => setActiveMatchIndex((index) => Math.min(matchCount - 1, index + 1))}
            disabled={matchCount === 0}
          >
            Next
          </button>
          <span className={styles.searchCount}>
            {matchCount === 0 ? '0/0' : `${activeMatchIndex + 1}/${matchCount}`}
          </span>

          <span className={styles.pageIndicator}>
            {estimatedPages ? `Pages: ~${estimatedPages} (estimated)` : 'Pages: unavailable'}
          </span>
        </div>
      </div>

      {state.status === 'loading' && <div>Loading…</div>}

      {state.status === 'ready' && (
        <div className={styles.banner}>
          Some elements like SmartArt, charts, embedded files, and custom fonts may not render.
        </div>
      )}

      {state.status === 'error' && (
        <div className={styles.error}>
          <div>{state.message}</div>
          {'fileUrl' in props ? (
            <button type="button" onClick={() => setRetryCount((count) => count + 1)}>
              Retry
            </button>
          ) : null}
        </div>
      )}

      {state.status === 'ready' && (
        <>
          {state.warnings?.length ? (
            <div className={styles.notice}>
              Some content may not render perfectly: {state.warnings.join(' | ')}
            </div>
          ) : null}
          <div className={styles.viewer} ref={viewerRef}>
            <div
              className={styles.content}
              ref={contentRef}
              style={{ transform: `scale(${zoomScale})` }}
              dangerouslySetInnerHTML={{ __html: state.html }}
            />
          </div>
        </>
      )}
    </div>
  );
}
