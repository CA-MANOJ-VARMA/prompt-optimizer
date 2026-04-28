import { useState, useEffect, useRef } from 'react';
import { computeDiff } from '../utils/diff.js';
import { estimateCost, formatCost, estimateTokens } from '../utils/tokens.js';
import { findModel } from '../utils/api.js';
import { exportPromptAsTxt, exportSessionAsJson, exportResultsAsCsv } from '../utils/export.js';
import { encodeStateToUrl } from '../utils/share.js';
import TestMatrix from './TestMatrix.jsx';
import { generateNewOutputs } from '../utils/api.js';
import './ResultPanel.css';

export default function ResultPanel({
  originalPrompt,
  versions,
  activeVersionIdx,
  onSelectVersion,
  improvedPrompt,
  observations,
  changes,
  testCaseAnalysis,
  passRate,
  usage,
  estimatedInput,
  error,
  isLoading,
  provider,
  modelId,
  rows,
  columns,
  columnMapping,
  fileName,
  onAddFewShot,
  apiKey,
  maxTokens,
}) {
  const [activeTab, setActiveTab]     = useState('prompt');
  const prevLoadingRef = useRef(false);

  // Auto-switch to reasoning tab the first time results arrive
  useEffect(() => {
    if (prevLoadingRef.current && !isLoading && observations) {
      setActiveTab('wizard');
    }
    prevLoadingRef.current = isLoading;
  }, [isLoading, observations]);
  const [showDiff, setShowDiff]       = useState(false);
  const [copied, setCopied]           = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [abVersionA, setAbVersionA]   = useState(0);
  const [abVersionB, setAbVersionB]   = useState(1);

  // Wizard State
  const [wizardStep, setWizardStep] = useState(1);
  const [step4Results, setStep4Results] = useState(null);
  const [step4Loading, setStep4Loading] = useState(false);
  const [step4Error, setStep4Error] = useState(null);

  useEffect(() => {
    if (isLoading) {
      setWizardStep(1);
      setStep4Results(null);
      setStep4Error(null);
    }
  }, [isLoading, activeVersionIdx]);

  async function handleRunStep4() {
    setStep4Loading(true);
    setStep4Error(null);
    try {
       const res = await generateNewOutputs({ apiKey, provider, model: modelId, maxTokens, temperature: 0.3, improvedPrompt, rows, columns, columnMapping });
       setStep4Results(res);
    } catch (e) {
       setStep4Error(e.message || 'Error running test cases');
    } finally {
       setStep4Loading(false);
    }
  }

  const model    = findModel(provider, modelId);
  const isActual = !!usage;
  const inputTok  = isActual ? usage.input_tokens  : estimatedInput;
  const outputTok = isActual ? usage.output_tokens : null;
  const totalTok  = isActual ? inputTok + outputTok : null;
  const cost      = isActual ? estimateCost(inputTok, outputTok, model) : null;

  const diffTokens =
    improvedPrompt && originalPrompt
      ? computeDiff(originalPrompt, improvedPrompt)
      : null;

  const hasReasoning      = observations || changes;
  const hasTestMatrix     = testCaseAnalysis && testCaseAnalysis.length > 0;
  const hasMultiVersion   = versions.length > 1;
  const isEmpty           = !isLoading && !improvedPrompt && !error;

  function handleCopy() {
    if (!improvedPrompt) return;
    navigator.clipboard.writeText(improvedPrompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  function handleShare() {
    const url = encodeStateToUrl({ initialPrompt: originalPrompt, versions, activeVersionIdx });
    if (!url) return;
    navigator.clipboard.writeText(url).then(() => {
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 2500);
    });
  }

  function handleExport(type) {
    setShowExportMenu(false);
    const base = fileName ? fileName.replace(/\.[^.]+$/, '') : 'prompt';
    if (type === 'txt') {
      exportPromptAsTxt(improvedPrompt, `${base}-improved.txt`);
    } else if (type === 'json') {
      exportSessionAsJson({
        originalPrompt,
        versions,
        rows,
        columns,
        columnMapping,
        fileName,
        exportedAt: new Date().toISOString(),
      }, `${base}-session.json`);
    } else if (type === 'csv') {
      exportResultsAsCsv(rows, columns, columnMapping, testCaseAnalysis, `${base}-results.csv`);
    }
  }

  return (
    <div className="result-panel" onClick={() => showExportMenu && setShowExportMenu(false)}>

      {/* ── Version selector (if multiple versions) ── */}
      {hasMultiVersion && (
        <div className="version-selector">
          <span className="version-selector-label">Iterations</span>
          <div className="version-tabs">
            {versions.map((v, i) => (
              <button
                key={v.id}
                className={`version-tab${i === activeVersionIdx ? ' active' : ''}`}
                onClick={() => onSelectVersion(i)}
                title={`Version ${i + 1}${v.passRate !== null ? ` — ${v.passRate}% pass` : ''}`}
              >
                v{i + 1}
                {v.passRate !== null && (
                  <span className={`version-tab-rate${v.passRate >= 70 ? ' good' : v.passRate >= 40 ? ' mid' : ' bad'}`}>
                    {v.passRate}%
                  </span>
                )}
              </button>
            ))}
          </div>
          {hasMultiVersion && (
            <button
              className={`version-ab-btn${activeTab === 'ab' ? ' active' : ''}`}
              onClick={() => setActiveTab(t => t === 'ab' ? 'prompt' : 'ab')}
              title="Compare two versions side by side"
            >
              <ABIcon /> A/B
            </button>
          )}
        </div>
      )}

      {/* ── Tab bar ── */}
      <div className="result-tabbar">
        <div className="result-tabs">
          <button
            className={`result-tab${activeTab === 'wizard' ? ' active' : ''}`}
            onClick={() => setActiveTab('wizard')}
          >
            <ReasoningIcon />
            Wizard
          </button>
          <button
            className={`result-tab${activeTab === 'prompt' ? ' active' : ''}`}
            onClick={() => setActiveTab('prompt')}
          >
            <PromptIcon />
            Improved Prompt
          </button>
          <button
            className={`result-tab${activeTab === 'reasoning' ? ' active' : ''}${hasReasoning ? ' has-content' : ''}`}
            onClick={() => setActiveTab('reasoning')}
          >
            <ReasoningIcon />
            Reasoning
            {hasReasoning && <span className="tab-dot" />}
          </button>
          <button
            className={`result-tab${activeTab === 'matrix' ? ' active' : ''}${hasTestMatrix ? ' has-content' : ''}`}
            onClick={() => setActiveTab('matrix')}
            title="Per-test-case scoring"
          >
            <MatrixIcon />
            Test Matrix
            {passRate !== null && (
              <span className={`tab-pass-rate${passRate >= 70 ? ' good' : passRate >= 40 ? ' mid' : ' bad'}`}>
                {passRate}%
              </span>
            )}
          </button>
          <button
            className={`result-tab${activeTab === 'ab' ? ' active' : ''}`}
            onClick={() => setActiveTab('ab')}
          >
            <ABIcon />
            A/B Compare
          </button>
        </div>

        {/* Actions — prompt tab only */}
        {activeTab === 'prompt' && improvedPrompt && (
          <div className="result-actions">
            <button
              className={`result-action-btn${showDiff ? ' active' : ''}`}
              onClick={() => setShowDiff((v) => !v)}
            >
              <DiffIcon />
              {showDiff ? 'Hide Diff' : 'Diff'}
            </button>

            {/* Export dropdown */}
            <div className="export-dropdown-wrap">
              <button
                className="result-action-btn"
                onClick={(e) => { e.stopPropagation(); setShowExportMenu(v => !v); }}
              >
                <ExportIcon />
                Export ▾
              </button>
              {showExportMenu && (
                <div className="export-menu" onClick={e => e.stopPropagation()}>
                  <button onClick={() => handleExport('txt')}>Improved prompt (.txt)</button>
                  <button onClick={() => handleExport('csv')} disabled={!rows.length}>Test results (.csv)</button>
                  <button onClick={() => handleExport('json')}>Full session (.json)</button>
                </div>
              )}
            </div>

            <button
              className={`result-action-btn${sharedCopied ? ' copied' : ''}`}
              onClick={handleShare}
              title="Copy shareable link"
            >
              {sharedCopied ? <CheckIcon /> : <ShareIcon />}
              {sharedCopied ? 'Copied!' : 'Share'}
            </button>

            <button
              className={`result-action-btn result-action-btn--copy${copied ? ' copied' : ''}`}
              onClick={handleCopy}
            >
              {copied ? <CheckIcon /> : <CopyIcon />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        )}
      </div>

      {/* ── Token stats bar ── */}
      <div className={`token-stats${isActual ? '' : ' token-stats--estimated'}`}>
        {!isActual && <div className="token-est-label">est. input</div>}
        <div className="token-stat">
          <span className="token-stat-label">Input</span>
          <span className="token-stat-value">{inputTok > 0 ? inputTok.toLocaleString() : '—'}</span>
        </div>
        <div className="token-stat-sep" />
        <div className="token-stat">
          <span className="token-stat-label">Output</span>
          <span className={`token-stat-value${isActual ? ' token-stat-value--teal' : ''}`}>
            {outputTok !== null ? outputTok.toLocaleString() : '—'}
          </span>
        </div>
        <div className="token-stat-sep" />
        <div className="token-stat">
          <span className="token-stat-label">Total</span>
          <span className="token-stat-value">{totalTok !== null ? totalTok.toLocaleString() : '—'}</span>
        </div>
        <div className="token-stat-sep" />
        <div className="token-stat">
          <span className="token-stat-label">Cost</span>
          <span className={`token-stat-value${isActual ? ' token-stat-value--green' : ''}`}>
            {isActual ? formatCost(cost) : '—'}
          </span>
        </div>
        {passRate !== null && (
          <>
            <div className="token-stat-sep" />
            <div className="token-stat">
              <span className="token-stat-label">Pass rate</span>
              <span className={`token-stat-value${passRate >= 70 ? ' token-stat-value--green' : passRate >= 40 ? ' token-stat-value--yellow' : ' token-stat-value--red'}`}>
                {passRate}%
              </span>
            </div>
          </>
        )}
      </div>

      {/* ── Content ── */}
      <div className="result-content">

        {/* Loading */}
        {isLoading && (
          <div className="result-loading">
            <div className="result-loading-pulse" />
            <div className="result-loading-pulse" style={{ width: '88%', animationDelay: '0.12s' }} />
            <div className="result-loading-pulse" style={{ width: '75%', animationDelay: '0.24s' }} />
            <div className="result-loading-pulse" style={{ width: '92%', animationDelay: '0.36s' }} />
            <div className="result-loading-pulse" style={{ width: '65%', animationDelay: '0.48s' }} />
            <div className="result-loading-pulse" style={{ width: '80%', animationDelay: '0.60s' }} />
            <p className="result-loading-label">Studying test cases and rewriting the prompt…</p>
          </div>
        )}

        {/* Error */}
        {error && !isLoading && (
          <div className="result-error">
            <ErrorIcon />
            <div><strong>Error</strong><p>{error}</p></div>
          </div>
        )}

        {/* Empty */}
        {isEmpty && (
          <div className="result-empty">
            <EmptyIcon />
            <p>Your improved prompt will appear here.</p>
            <p>Upload a test data file and click <strong>Analyze &amp; Improve Prompt</strong>.</p>
          </div>
        )}

        {/* ── Prompt tab ── */}
        {!isLoading && improvedPrompt && activeTab === 'prompt' && (
          <>
            <PromptTokenBar
              originalTokens={estimateTokens(originalPrompt)}
              improvedTokens={estimateTokens(improvedPrompt)}
            />

            {showDiff && diffTokens ? (
              <>
                <div className="diff-legend">
                  <span className="diff-legend-item diff-legend-item--added">Added</span>
                  <span className="diff-legend-item diff-legend-item--removed">Removed</span>
                  <span className="diff-legend-item">Unchanged</span>
                </div>
                <div className="diff-view">
                  {diffTokens.map((token, i) => (
                    <span
                      key={i}
                      className={
                        token.type === 'added'   ? 'diff-added'   :
                        token.type === 'removed' ? 'diff-removed' : undefined
                      }
                    >
                      {token.text}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <pre className="result-output">{improvedPrompt}</pre>
            )}
          </>
        )}

        {/* ── Wizard Tab ── */}
        {!isLoading && activeTab === 'wizard' && hasReasoning && (
          <div className="wizard-container">
            <div className="wizard-header">
              <div className={`wizard-step-dot ${wizardStep >= 1 ? 'active' : ''}`}>1</div>
              <div className={`wizard-step-line ${wizardStep >= 2 ? 'active' : ''}`} />
              <div className={`wizard-step-dot ${wizardStep >= 2 ? 'active' : ''}`}>2</div>
              <div className={`wizard-step-line ${wizardStep >= 3 ? 'active' : ''}`} />
              <div className={`wizard-step-dot ${wizardStep >= 3 ? 'active' : ''}`}>3</div>
              <div className={`wizard-step-line ${wizardStep >= 4 ? 'active' : ''}`} />
              <div className={`wizard-step-dot ${wizardStep >= 4 ? 'active' : ''}`}>4</div>
            </div>

            <div className="wizard-content">
              {wizardStep === 1 && (
                <div className="wizard-step-view animate-fade-in">
                  <h2>Step 1: Analysis</h2>
                  <p className="wizard-desc">Analyzing why the inputs and expected outputs match or don't match.</p>
                  <ObservationsList text={observations} />
                  <div className="wizard-actions">
                    <button className="wizard-btn-next" onClick={() => setWizardStep(2)}>NEXT ➔</button>
                  </div>
                </div>
              )}
              {wizardStep === 2 && (
                <div className="wizard-step-view animate-fade-in">
                  <h2>Step 2: Proposed Changes</h2>
                  <p className="wizard-desc">What changes need to be made to the prompt and why.</p>
                  <ChangesList text={changes} />
                  <div className="wizard-actions">
                    <button className="wizard-btn-prev" onClick={() => setWizardStep(1)}>⬅ BACK</button>
                    <button className="wizard-btn-next" onClick={() => setWizardStep(3)}>NEXT ➔</button>
                  </div>
                </div>
              )}
              {wizardStep === 3 && (
                <div className="wizard-step-view animate-fade-in">
                  <h2>Step 3: Updated Prompt</h2>
                  <p className="wizard-desc">The applied changes shown below.</p>
                  <div className="wizard-prompt-box">
                    <pre>{improvedPrompt}</pre>
                  </div>
                  <div className="wizard-actions">
                    <button className="wizard-btn-prev" onClick={() => setWizardStep(2)}>⬅ BACK</button>
                    <button className="wizard-btn-next" onClick={() => { setWizardStep(4); handleRunStep4(); }}>NEXT ➔</button>
                  </div>
                </div>
              )}
              {wizardStep === 4 && (
                <div className="wizard-step-view animate-fade-in">
                  <h2>Step 4: Comparison</h2>
                  <p className="wizard-desc">Running the inputs again to compare given outputs vs new outputs.</p>
                  {step4Loading && (
                    <div className="result-loading">
                      <div className="result-loading-pulse" />
                      <div className="result-loading-pulse" style={{ width: '80%', animationDelay: '0.12s' }} />
                      <p className="result-loading-label">Generating new outputs and comparing...</p>
                    </div>
                  )}
                  {step4Error && (
                    <div className="result-error">
                      <ErrorIcon /> <div><strong>Error</strong><p>{step4Error}</p></div>
                    </div>
                  )}
                  {step4Results && (
                    <div className="step4-results-list">
                      {step4Results.map((r, i) => (
                        <div key={i} className="step4-card">
                          <h4 className="step4-card-title">Test Case {r.row}</h4>
                          <div className="step4-grid">
                            <div className="step4-col">
                              <span className="step4-label">Input</span>
                              <pre className="step4-val">{r.inputText}</pre>
                            </div>
                            <div className="step4-col">
                              <span className="step4-label">Given Expected Output</span>
                              <pre className="step4-val">{r.expectedOutput}</pre>
                            </div>
                            <div className="step4-col">
                              <span className="step4-label">New Output</span>
                              <pre className="step4-val">{r.newOutput}</pre>
                            </div>
                          </div>
                          <div className="step4-reasoning">
                            <strong>Reasoning on Difference:</strong> {r.reasoning}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="wizard-actions">
                    <button className="wizard-btn-prev" onClick={() => setWizardStep(3)}>⬅ BACK</button>
                    {!step4Loading && <button className="wizard-btn-next" onClick={handleRunStep4}>Rerun Test</button>}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Reasoning tab ── */}
        {!isLoading && activeTab === 'reasoning' && (
          <>
            {!hasReasoning ? (
              <div className="result-empty">
                <EmptyIcon />
                {improvedPrompt
                  ? <p>Reasoning was not returned — the model may have hit the output token limit. Try raising <strong>Max output tokens</strong> in Settings.</p>
                  : <p>Run an analysis to see reasoning here.</p>
                }
              </div>
            ) : (
              <div className="reasoning-tab-content">
                {observations && (
                  <section className="reasoning-section">
                    <div className="reasoning-section-header">
                      <ObsIcon />
                      What was observed in the test data
                    </div>
                    <ObservationsList text={observations} />
                  </section>
                )}
                {changes && (
                  <section className="reasoning-section">
                    <div className="reasoning-section-header">
                      <ChangesIcon />
                      Changes made to the prompt
                    </div>
                    <ChangesList text={changes} />
                  </section>
                )}
              </div>
            )}
          </>
        )}

        {/* ── Test Matrix tab ── */}
        {!isLoading && activeTab === 'matrix' && (
          <TestMatrix
            testCaseAnalysis={testCaseAnalysis}
            rows={rows}
            columns={columns}
            columnMapping={columnMapping}
            onAddFewShot={onAddFewShot}
          />
        )}

        {/* ── A/B Compare tab ── */}
        {!isLoading && activeTab === 'ab' && (
          <ABCompare
            versions={versions}
            versionA={abVersionA}
            versionB={abVersionB}
            onChangeA={setAbVersionA}
            onChangeB={setAbVersionB}
          />
        )}
      </div>
    </div>
  );
}

// ─── A/B Compare ──────────────────────────────────────────────────────────────

function ABCompare({ versions, versionA, versionB, onChangeA, onChangeB }) {
  if (versions.length < 2) {
    return (
      <div className="result-empty">
        <EmptyIcon />
        <p>Run batch iterations (2+) to compare versions here.</p>
      </div>
    );
  }

  const a = versions[Math.min(versionA, versions.length - 1)];
  const b = versions[Math.min(versionB, versions.length - 1)];

  return (
    <div className="ab-compare">
      <div className="ab-selectors">
        <label className="ab-selector">
          <span className="ab-selector-label ab-a">Version A</span>
          <select value={versionA} onChange={e => onChangeA(Number(e.target.value))}>
            {versions.map((v, i) => <option key={v.id} value={i}>v{i + 1}{v.passRate !== null ? ` (${v.passRate}%)` : ''}</option>)}
          </select>
        </label>
        <span className="ab-vs">vs</span>
        <label className="ab-selector">
          <span className="ab-selector-label ab-b">Version B</span>
          <select value={versionB} onChange={e => onChangeB(Number(e.target.value))}>
            {versions.map((v, i) => <option key={v.id} value={i}>v{i + 1}{v.passRate !== null ? ` (${v.passRate}%)` : ''}</option>)}
          </select>
        </label>
      </div>

      <div className="ab-grid">
        {/* Pass rate bars */}
        <div className="ab-col ab-col--a">
          <div className="ab-col-header">Version {versionA + 1}</div>
          {a.passRate !== null && (
            <div className="ab-metric">
              <span className="ab-metric-label">Pass rate</span>
              <span className={`ab-metric-val${a.passRate >= 70 ? ' good' : a.passRate >= 40 ? ' mid' : ' bad'}`}>
                {a.passRate}%
              </span>
            </div>
          )}
          <div className="ab-metric">
            <span className="ab-metric-label">Tokens</span>
            <span className="ab-metric-val">~{estimateTokens(a.improvedPrompt).toLocaleString()}</span>
          </div>
          <div className="ab-metric">
            <span className="ab-metric-label">Changes</span>
            <span className="ab-metric-val">{a.changes ? a.changes.split('\n').filter(l => /^\d+\./.test(l)).length : '—'}</span>
          </div>
          <pre className="ab-prompt">{a.improvedPrompt}</pre>
        </div>

        <div className="ab-divider" />

        <div className="ab-col ab-col--b">
          <div className="ab-col-header">Version {versionB + 1}</div>
          {b.passRate !== null && (
            <div className="ab-metric">
              <span className="ab-metric-label">Pass rate</span>
              <span className={`ab-metric-val${b.passRate >= 70 ? ' good' : b.passRate >= 40 ? ' mid' : ' bad'}`}>
                {b.passRate}%
              </span>
            </div>
          )}
          <div className="ab-metric">
            <span className="ab-metric-label">Tokens</span>
            <span className="ab-metric-val">~{estimateTokens(b.improvedPrompt).toLocaleString()}</span>
          </div>
          <div className="ab-metric">
            <span className="ab-metric-label">Changes</span>
            <span className="ab-metric-val">{b.changes ? b.changes.split('\n').filter(l => /^\d+\./.test(l)).length : '—'}</span>
          </div>
          <pre className="ab-prompt">{b.improvedPrompt}</pre>
        </div>
      </div>
    </div>
  );
}

// ─── Prompt token comparison bar ─────────────────────────────────────────────

function PromptTokenBar({ originalTokens, improvedTokens }) {
  const delta = improvedTokens - originalTokens;
  const pct   = originalTokens > 0 ? Math.round((improvedTokens / originalTokens) * 100) : 100;
  const deltaLabel = delta === 0 ? 'no change' : delta > 0 ? `+${delta.toLocaleString()} tokens` : `${delta.toLocaleString()} tokens`;
  const deltaClass = delta > 0 ? 'ptb-delta--up' : delta < 0 ? 'ptb-delta--down' : 'ptb-delta--same';
  const maxTok = Math.max(originalTokens, improvedTokens, 1);
  const origW  = Math.round((originalTokens / maxTok) * 100);
  const impW   = Math.round((improvedTokens / maxTok) * 100);

  return (
    <div className="ptb-wrap">
      <div className="ptb-row">
        <span className="ptb-label">Initial prompt</span>
        <div className="ptb-bar-track">
          <div className="ptb-bar ptb-bar--original" style={{ width: `${origW}%` }} />
        </div>
        <span className="ptb-count ptb-count--original">~{originalTokens.toLocaleString()} tokens</span>
      </div>
      <div className="ptb-row">
        <span className="ptb-label">Improved prompt</span>
        <div className="ptb-bar-track">
          <div className="ptb-bar ptb-bar--improved" style={{ width: `${impW}%` }} />
        </div>
        <span className="ptb-count ptb-count--improved">~{improvedTokens.toLocaleString()} tokens</span>
      </div>
      <div className="ptb-footer">
        <span className="ptb-pct">{pct}% of original size</span>
        <span className={`ptb-delta ${deltaClass}`}>{deltaLabel}</span>
      </div>
    </div>
  );
}

// ─── Renderers ────────────────────────────────────────────────────────────────

function ObservationsList({ text }) {
  const lines   = text.split('\n').map(l => l.trim()).filter(Boolean);
  const bullets = lines.filter(l => l.startsWith('-') || l.startsWith('•'));
  const intros  = lines.filter(l => !l.startsWith('-') && !l.startsWith('•'));
  return (
    <div className="obs-wrap">
      {intros.map((line, i) => <p key={i} className="obs-intro">{line}</p>)}
      <ul className="obs-list">
        {bullets.map((line, i) => <li key={i} className="obs-item">{line.replace(/^[-•]\s*/, '')}</li>)}
      </ul>
    </div>
  );
}

function ChangesList({ text }) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const items = [];
  let current = null;
  lines.forEach(line => {
    const m = line.match(/^\d+\.\s+\*\*(.+?)\*\*[:\s]+([\s\S]*)/);
    if (m) {
      if (current) items.push(current);
      current = { title: m[1], body: m[2].trim() };
    } else if (line.match(/^\d+\.\s+/)) {
      if (current) items.push(current);
      current = { title: null, body: line.replace(/^\d+\.\s+/, '') };
    } else if (current) {
      current.body += ' ' + line;
    }
  });
  if (current) items.push(current);
  return (
    <ol className="changes-list">
      {items.map((item, i) => (
        <li key={i} className="change-item">
          <div className="change-num">{i + 1}</div>
          <div className="change-body">
            {item.title && <span className="change-title">{item.title}</span>}
            <span className="change-desc">{item.body}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function PromptIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
    </svg>
  );
}
function ReasoningIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  );
}
function MatrixIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
    </svg>
  );
}
function ABIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="17" y1="10" x2="3" y2="10"/>
      <line x1="21" y1="6" x2="3" y2="6"/>
      <line x1="21" y1="14" x2="3" y2="14"/>
      <line x1="17" y1="18" x2="3" y2="18"/>
    </svg>
  );
}
function ObsIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  );
}
function ChangesIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  );
}
function DiffIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5"/>
      <path d="M11 13l9-9"/><path d="M15 4h5v5"/>
    </svg>
  );
}
function ExportIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  );
}
function ShareIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
    </svg>
  );
}
function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  );
}
function ErrorIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}>
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="8" x2="12" y2="12"/>
      <line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
  );
}
function EmptyIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.25 }}>
      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
    </svg>
  );
}
