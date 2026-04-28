import { estimateTokens } from '../utils/tokens.js';
import FileUpload from './FileUpload.jsx';
import ColumnMapper from './ColumnMapper.jsx';
import DataPreview from './DataPreview.jsx';
import './PromptEditor.css';

export default function PromptEditor({
  prompt,
  onPromptChange,
  systemPrompt,
  onSystemPromptChange,
  useSystemPrompt,
  onToggleSystemPrompt,
  rows,
  columns,
  columnMapping,
  onColumnMappingChange,
  onTestDataLoaded,
  onFileError,
  fileError,
  onAnalyze,
  isLoading,
  hasApiKey,
  batchCount,
  onBatchCountChange,
  onOpenTemplates,
  batchProgress,
}) {
  const estimatedTokens = estimateTokens(prompt);
  const hasFile = rows && rows.length > 0;

  const hasInput  = columns.some((c) => columnMapping[c] === 'input');
  const hasOutput = columns.some((c) => columnMapping[c] === 'output');
  const mappingOk = hasInput && hasOutput;

  const canAnalyze = prompt.trim() && hasFile && mappingOk && hasApiKey && !isLoading;

  return (
    <div className="editor-panel">

      {/* Initial Prompt */}
      <div className="editor-block">
        <div className="editor-section-title">
          <span className="section-dot" />
          Initial Prompt
          <div className="editor-title-actions">
            <button
              className={`editor-split-btn${useSystemPrompt ? ' active' : ''}`}
              onClick={onToggleSystemPrompt}
              title="Add optimizer instructions — tell the optimizer what to add or change in your prompt"
            >
              <SplitIcon />
              {useSystemPrompt ? 'Instructions ✓' : 'Instructions'}
            </button>
            <button className="editor-templates-btn" onClick={onOpenTemplates} title="Open templates library">
              <TemplateIcon />
              Templates
            </button>
          </div>
        </div>

        {useSystemPrompt && (
          <div className="editor-textarea-wrap editor-textarea-wrap--system">
            <div className="editor-split-label">
              <SystemIcon /> Optimizer Instructions
            </div>
            <textarea
              className="editor-textarea editor-textarea--system"
              placeholder="Tell the optimizer what to add or change — e.g. 'Output must be strict JSON', 'Add chain-of-thought reasoning', 'Make the tone more concise'…"
              value={systemPrompt}
              onChange={(e) => onSystemPromptChange(e.target.value)}
              spellCheck={false}
            />
            <div className="editor-meta editor-meta--subtle">
              <span className="editor-meta-stat">
                <span className="editor-meta-label">Tokens</span>
                <span className="editor-meta-value">~{estimateTokens(systemPrompt).toLocaleString()}</span>
              </span>
            </div>
          </div>
        )}

        <div className="editor-textarea-wrap">
          {useSystemPrompt && (
            <div className="editor-split-label">
              <UserIcon /> Prompt to Optimize
            </div>
          )}
          <textarea
            className="editor-textarea"
            placeholder="Paste the prompt you have built and want to improve…"
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            spellCheck={false}
          />
          <div className="editor-meta">
            <span className="editor-meta-stat">
              <span className="editor-meta-label">Chars</span>
              <span className="editor-meta-value">{prompt.length.toLocaleString()}</span>
            </span>
            <span className="editor-meta-sep" />
            <span className="editor-meta-stat editor-meta-stat--token">
              <TokenIcon />
              <span className="editor-meta-label">Tokens</span>
              <span className="editor-meta-value editor-meta-value--accent">
                ~{estimatedTokens.toLocaleString()}
              </span>
            </span>
            {prompt && (
              <button className="editor-clear" onClick={() => onPromptChange('')}>Clear</button>
            )}
          </div>
        </div>
      </div>

      {/* Test Data */}
      <div className="editor-block">
        <div className="editor-section-title">
          <span className="section-dot section-dot--teal" />
          Test Data
          <span className="section-hint">any columns · map roles below</span>
        </div>

        <FileUpload
          onDataLoaded={onTestDataLoaded}
          onError={onFileError}
          hasData={hasFile}
          rowCount={rows?.length ?? 0}
          columnCount={columns?.length ?? 0}
        />

        {fileError && (
          <div className="editor-error">
            <ErrorIcon /> {fileError}
          </div>
        )}

        {hasFile && (
          <ColumnMapper
            columns={columns}
            mapping={columnMapping}
            onChange={onColumnMappingChange}
          />
        )}

        {hasFile && mappingOk && (
          <DataPreview rows={rows} columns={columns} mapping={columnMapping} />
        )}
      </div>

      {/* Status hints */}
      {!hasApiKey && (
        <div className="editor-warning"><WarnIcon /> Add your API key in Settings to start.</div>
      )}
      {hasApiKey && !prompt.trim() && (
        <div className="editor-hint"><HintIcon /> Paste your initial prompt above.</div>
      )}
      {hasApiKey && prompt.trim() && !hasFile && (
        <div className="editor-hint"><HintIcon /> Upload a test data file to enable analysis.</div>
      )}
      {hasFile && !mappingOk && (
        <div className="editor-warning">
          <WarnIcon /> Assign at least one <strong>Input</strong> and one <strong>Output</strong> column.
        </div>
      )}

      {/* Batch controls + analyze button */}
      <div className="analyze-row">
        <div className="batch-control" title="Number of optimization iterations to run sequentially">
          <span className="batch-label">Iterations</span>
          {[1, 2, 3, 5].map(n => (
            <button
              key={n}
              className={`batch-btn${batchCount === n ? ' active' : ''}`}
              onClick={() => onBatchCountChange(n)}
              disabled={isLoading}
            >
              {n}×
            </button>
          ))}
        </div>

        <button
          className={`analyze-btn${isLoading ? ' loading' : ''}`}
          onClick={onAnalyze}
          disabled={!canAnalyze}
        >
          {isLoading ? (
            batchProgress
              ? <><span className="spinner" /> Pass {batchProgress.current}/{batchProgress.total}…</>
              : <><span className="spinner" /> Analyzing…</>
          ) : (
            <>
              <AnalyzeIcon />
              Analyze &amp; Improve
              {hasFile && <span className="analyze-btn-badge">{rows.length}</span>}
              {batchCount > 1 && <span className="analyze-btn-batch">×{batchCount}</span>}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function TokenIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
    </svg>
  );
}

function AnalyzeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  );
}
function WarnIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}
function HintIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}
function ErrorIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}
function TemplateIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  );
}
function SplitIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="21" y1="10" x2="3" y2="10"/>
      <path d="M21 6H3"/><path d="M21 14H3"/><path d="M21 18H3"/>
    </svg>
  );
}
function SystemIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
    </svg>
  );
}
function UserIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  );
}
