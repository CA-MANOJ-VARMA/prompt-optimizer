import { useState, useCallback, useMemo, useEffect } from 'react';
import Header from './components/Header.jsx';
import ConfigPanel from './components/ConfigPanel.jsx';
import PromptEditor from './components/PromptEditor.jsx';
import ResultPanel from './components/ResultPanel.jsx';
import HistoryPanel from './components/HistoryPanel.jsx';
import TemplatesPanel from './components/TemplatesPanel.jsx';
import { analyzeAndImprove } from './utils/api.js';
import { estimateInputTokens } from './utils/tokens.js';
import { detectColumnRoles } from './utils/fileParser.js';
import { loadTemplates, addTemplate, deleteTemplate } from './utils/templates.js';
import { decodeStateFromUrl, clearShareHash } from './utils/share.js';
import './App.css';

const STORAGE_KEY = 'prompt-optimizer-config';
const HISTORY_KEY = 'prompt-optimizer-history';

function loadConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (!parsed.provider)       parsed.provider       = 'anthropic';
      if (!parsed.maxInputTokens) parsed.maxInputTokens = 32768;
      if (!parsed.batchCount)     parsed.batchCount     = 1;
      if (!parsed.maxTokens || parsed.maxTokens < 4096) parsed.maxTokens = 4096;
      return parsed;
    }
  } catch {}
  return {
    apiKey:         '',
    provider:       'anthropic',
    model:          'claude-sonnet-4-6',
    maxInputTokens: 32768,
    maxTokens:      4096,
    temperature:    0.3,
    batchCount:     1,
  };
}

function loadHistory() {
  try {
    const saved = localStorage.getItem(HISTORY_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
}

function saveHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-50)));
  } catch {}
}

export default function App() {
  const [config, setConfig]           = useState(loadConfig);
  const [showConfig, setShowConfig]   = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates]     = useState(loadTemplates);

  // Input
  const [initialPrompt, setInitialPrompt] = useState('');
  const [systemPromptText, setSystemPromptText] = useState('');
  const [useSystemPrompt, setUseSystemPrompt] = useState(false);
  const [rows, setRows]                   = useState([]);
  const [columns, setColumns]             = useState([]);
  const [columnMapping, setColumnMapping] = useState({});
  const [fileName, setFileName]           = useState('');
  const [fileError, setFileError]         = useState('');

  // Versions (within current session)
  const [versions, setVersions]           = useState([]);
  const [activeVersionIdx, setActiveVersionIdx] = useState(0);

  // Batch/loading state
  const [isLoading, setIsLoading]         = useState(false);
  const [batchProgress, setBatchProgress] = useState(null); // {current, total}
  const [error, setError]                 = useState(null);

  const [history, setHistory] = useState(loadHistory);

  // Restore from shared URL on mount
  useEffect(() => {
    const shared = decodeStateFromUrl();
    if (shared) {
      if (shared.initialPrompt) setInitialPrompt(shared.initialPrompt);
      if (shared.versions && shared.versions.length > 0) {
        setVersions(shared.versions);
        setActiveVersionIdx(shared.activeVersionIdx ?? shared.versions.length - 1);
      }
      clearShareHash();
    }
  }, []);

  // Derive display state from the active version
  const currentVersion = versions[activeVersionIdx] ?? null;
  const improvedPrompt    = currentVersion?.improvedPrompt    ?? '';
  const observations      = currentVersion?.observations      ?? null;
  const changes           = currentVersion?.changes           ?? null;
  const testCaseAnalysis  = currentVersion?.testCaseAnalysis  ?? null;
  const passRate          = currentVersion?.passRate          ?? null;
  const usage             = currentVersion?.usage             ?? null;

  const estimatedInput = useMemo(
    () => estimateInputTokens(initialPrompt, rows, columns, columnMapping),
    [initialPrompt, rows, columns, columnMapping]
  );

  function handleSaveConfig(newConfig) {
    setConfig(newConfig);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig)); } catch {}
  }

  function handleTestDataLoaded(newRows, newColumns, name) {
    setRows(newRows);
    setColumns(newColumns);
    setColumnMapping(detectColumnRoles(newColumns));
    setFileName(name);
    setFileError('');
    setVersions([]);
    setActiveVersionIdx(0);
  }

  function handleFileError(msg) {
    setFileError(msg);
    setRows([]);
    setColumns([]);
    setColumnMapping({});
    setFileName('');
  }

  const handleAnalyze = useCallback(async () => {
    const hasInput  = columns.some((c) => columnMapping[c] === 'input');
    const hasOutput = columns.some((c) => columnMapping[c] === 'output');
    if (!initialPrompt.trim() || !rows.length || !hasInput || !hasOutput || !config.apiKey) return;

    const batchCount = Math.max(1, Math.min(5, config.batchCount || 1));
    const optimizerInstructions = useSystemPrompt && systemPromptText.trim() ? systemPromptText.trim() : undefined;

    setIsLoading(true);
    setError(null);
    setVersions([]);
    setActiveVersionIdx(0);
    setBatchProgress(batchCount > 1 ? { current: 0, total: batchCount } : null);

    const newVersions = [];
    let currentPrompt = initialPrompt;

    try {
      for (let i = 0; i < batchCount; i++) {
        if (batchCount > 1) setBatchProgress({ current: i + 1, total: batchCount });

        const result = await analyzeAndImprove({
          apiKey:               config.apiKey,
          provider:             config.provider,
          model:                config.model,
          maxTokens:            config.maxTokens,
          temperature:          config.temperature,
          initialPrompt:        currentPrompt,
          rows,
          columns,
          columnMapping,
          optimizerInstructions: i === 0 ? optimizerInstructions : undefined,
        });

        const version = {
          id:             Date.now() + Math.random(),
          versionNum:     i + 1,
          timestamp:      Date.now(),
          initialPrompt:  currentPrompt,
          improvedPrompt: result.improvedPrompt,
          observations:   result.observations,
          changes:        result.changes,
          testCaseAnalysis: result.testCaseAnalysis,
          passRate:       result.passRate,
          usage:          result.usage,
        };

        newVersions.push(version);
        setVersions([...newVersions]);
        setActiveVersionIdx(newVersions.length - 1);

        // Next iteration uses this version's output as input
        currentPrompt = result.improvedPrompt;
      }

      // Add last version to history
      const last = newVersions[newVersions.length - 1];
      const entry = {
        id:             Date.now() + Math.random(),
        timestamp:      Date.now(),
        initialPrompt,
        improvedPrompt: last.improvedPrompt,
        observations:   last.observations,
        changes:        last.changes,
        testCaseAnalysis: last.testCaseAnalysis,
        passRate:       last.passRate,
        fileName,
        rowCount:       rows.length,
        columnCount:    columns.length,
        usage:          last.usage,
        provider:       config.provider,
        model:          config.model,
        rows,
        columns,
        columnMapping,
        versionCount:   newVersions.length,
      };

      setHistory((prev) => {
        const updated = [...prev, entry];
        saveHistory(updated);
        return updated;
      });
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
      setBatchProgress(null);
    }
  }, [initialPrompt, systemPromptText, useSystemPrompt, rows, columns, columnMapping, fileName, config]);

  function handleRestore(item) {
    setInitialPrompt(item.initialPrompt);
    setRows(item.rows || []);
    setColumns(item.columns || []);
    setColumnMapping(item.columnMapping || {});
    setFileName(item.fileName || '');
    setError(null);
    setFileError('');
    // Restore as a single version
    const restoredVersion = {
      id:               item.id,
      versionNum:       1,
      timestamp:        item.timestamp,
      initialPrompt:    item.initialPrompt,
      improvedPrompt:   item.improvedPrompt,
      observations:     item.observations || null,
      changes:          item.changes || null,
      testCaseAnalysis: item.testCaseAnalysis || null,
      passRate:         item.passRate ?? null,
      usage:            item.usage,
    };
    setVersions([restoredVersion]);
    setActiveVersionIdx(0);
    setShowHistory(false);
  }

  function handleClearHistory() {
    setHistory([]);
    saveHistory([]);
  }

  function handleSaveTemplate(name, content) {
    setTemplates(prev => addTemplate(prev, name, content));
  }

  function handleDeleteTemplate(id) {
    setTemplates(prev => deleteTemplate(prev, id));
  }

  function handleApplyTemplate(content) {
    setInitialPrompt(content);
  }

  function handleAddFewShot(examplesText) {
    setInitialPrompt(prev => prev ? `${prev}\n\n${examplesText}` : examplesText);
  }

  return (
    <div className="app">
      <Header
        onToggleConfig={() => setShowConfig(true)}
        onToggleHistory={() => setShowHistory(true)}
        historyCount={history.length}
      />

      <main className="app-main">
        <div className="split-panel split-panel--left">
          <PromptEditor
            prompt={initialPrompt}
            onPromptChange={setInitialPrompt}
            systemPrompt={systemPromptText}
            onSystemPromptChange={setSystemPromptText}
            useSystemPrompt={useSystemPrompt}
            onToggleSystemPrompt={() => setUseSystemPrompt(v => !v)}
            rows={rows}
            columns={columns}
            columnMapping={columnMapping}
            onColumnMappingChange={setColumnMapping}
            onTestDataLoaded={handleTestDataLoaded}
            onFileError={handleFileError}
            fileError={fileError}
            onAnalyze={handleAnalyze}
            isLoading={isLoading}
            hasApiKey={!!config.apiKey}
            batchCount={config.batchCount || 1}
            onBatchCountChange={(n) => handleSaveConfig({ ...config, batchCount: n })}
            onOpenTemplates={() => setShowTemplates(true)}
            batchProgress={batchProgress}
          />
        </div>

        <div className="split-divider" />

        <div className="split-panel split-panel--right">
          <ResultPanel
            originalPrompt={initialPrompt}
            versions={versions}
            activeVersionIdx={activeVersionIdx}
            onSelectVersion={setActiveVersionIdx}
            improvedPrompt={improvedPrompt}
            observations={observations}
            changes={changes}
            testCaseAnalysis={testCaseAnalysis}
            passRate={passRate}
            usage={usage}
            estimatedInput={estimatedInput}
            error={error}
            isLoading={isLoading}
            provider={config.provider}
            modelId={config.model}
            apiKey={config.apiKey}
            maxTokens={config.maxTokens}
            rows={rows}
            columns={columns}
            columnMapping={columnMapping}
            fileName={fileName}
            onAddFewShot={handleAddFewShot}
          />
        </div>
      </main>

      {showConfig && (
        <ConfigPanel
          config={config}
          onSave={handleSaveConfig}
          onClose={() => setShowConfig(false)}
        />
      )}

      {showHistory && (
        <HistoryPanel
          history={history}
          onRestore={handleRestore}
          onClear={handleClearHistory}
          onClose={() => setShowHistory(false)}
        />
      )}

      {showTemplates && (
        <TemplatesPanel
          templates={templates}
          currentPrompt={initialPrompt}
          onApply={handleApplyTemplate}
          onSave={handleSaveTemplate}
          onDelete={handleDeleteTemplate}
          onClose={() => setShowTemplates(false)}
        />
      )}
    </div>
  );
}
