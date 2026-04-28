import { useRef, useState } from 'react';
import { parseFile } from '../utils/fileParser.js';
import './FileUpload.css';

export default function FileUpload({ onDataLoaded, onError, hasData, rowCount, columnCount }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fileName, setFileName] = useState('');
  const [warnings, setWarnings] = useState([]);

  async function processFile(file) {
    if (!file) return;
    setIsProcessing(true);
    setWarnings([]);

    try {
      const { rows, columns, warnings: w } = await parseFile(file);
      setFileName(file.name);
      setWarnings(w);
      onDataLoaded(rows, columns, file.name);
    } catch (err) {
      onError(err.message);
      setFileName('');
    } finally {
      setIsProcessing(false);
    }
  }

  function handleFileChange(e) {
    processFile(e.target.files[0]);
    e.target.value = ''; // reset so same file can be re-uploaded
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    processFile(e.dataTransfer.files[0]);
  }

  function handleDragOver(e) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave() {
    setIsDragging(false);
  }

  function handleClear(e) {
    e.stopPropagation();
    setFileName('');
    setWarnings([]);
    onDataLoaded([], [], '');
  }

  return (
    <div className="file-upload-section">
      <div
        className={`file-drop-zone${isDragging ? ' dragging' : ''}${hasData ? ' has-file' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xls,.xlsx"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        {isProcessing ? (
          <div className="file-drop-inner">
            <span className="file-spinner" />
            <span className="file-drop-label">Parsing file…</span>
          </div>
        ) : hasData ? (
          <div className="file-drop-inner file-drop-inner--loaded">
            <FileIcon />
            <div className="file-info">
              <span className="file-name">{fileName}</span>
              <span className="file-rows">{rowCount} rows · {columnCount} columns</span>
            </div>
            <button className="file-remove-btn" onClick={handleClear} title="Remove file">
              <XIcon />
            </button>
          </div>
        ) : (
          <div className="file-drop-inner">
            <UploadIcon />
            <div>
              <span className="file-drop-label">Drop your file here or <span className="file-drop-link">browse</span></span>
              <span className="file-drop-hint">.csv · .xls · .xlsx — columns: input, output, remarks</span>
            </div>
          </div>
        )}
      </div>

      {warnings.length > 0 && (
        <div className="file-warnings">
          <WarnIcon />
          <div>
            {warnings.slice(0, 3).map((w, i) => (
              <p key={i}>{w}</p>
            ))}
            {warnings.length > 3 && <p>…and {warnings.length - 3} more warnings</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function UploadIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-muted)' }}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--teal)', flexShrink: 0 }}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function WarnIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
