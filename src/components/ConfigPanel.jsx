import { useState, useEffect } from 'react';
import { PROVIDERS, MODELS, DEFAULT_MODELS } from '../utils/api.js';
import './ConfigPanel.css';

export default function ConfigPanel({ config, onSave, onClose }) {
  const [local, setLocal]       = useState({ ...config });
  const [showKey, setShowKey]   = useState(false);
  const [saved, setSaved]       = useState(false);
  const [customModel, setCustomModel] = useState('');

  useEffect(() => {
    setLocal({ ...config });
    // Populate custom input if config.model isn't in the predefined list
    const known = (MODELS[config.provider] || []).some((m) => m.id === config.model);
    setCustomModel(known ? '' : config.model);
  }, [config]);

  function set(key, value) {
    setLocal((prev) => ({ ...prev, [key]: value }));
  }

  function handleProviderChange(providerId) {
    setCustomModel('');
    setLocal((prev) => ({
      ...prev,
      provider: providerId,
      model: DEFAULT_MODELS[providerId],
    }));
  }

  function handleCardSelect(modelId) {
    setCustomModel('');
    set('model', modelId);
  }

  function handleCustomModelChange(e) {
    const val = e.target.value;
    setCustomModel(val);
    // Only override model if the user has typed something non-empty
    if (val.trim()) set('model', val.trim());
    else {
      // Restore default when cleared
      set('model', DEFAULT_MODELS[local.provider]);
    }
  }

  function handleSave() {
    onSave(local);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  const currentModels = MODELS[local.provider] || [];
  const isCustomActive = customModel.trim() !== '';
  const totalTokens = (local.maxInputTokens || 0) + (local.maxTokens || 0);

  const apiKeyPlaceholder = { anthropic: 'sk-ant-...', openai: 'sk-...', groq: 'gsk_...' }[local.provider] || 'API key';
  const apiKeyLink = {
    anthropic: 'https://console.anthropic.com/settings/keys',
    openai:    'https://platform.openai.com/api-keys',
    groq:      'https://console.groq.com/keys',
  }[local.provider];

  return (
    <div className="config-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="config-panel">

        <div className="config-header">
          <h2 className="config-title"><GearIcon /> Settings</h2>
          <button className="config-close" onClick={onClose}>×</button>
        </div>

        <div className="config-body">

          {/* Provider */}
          <div className="config-field">
            <label className="config-label">Provider</label>
            <div className="provider-tabs">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  className={`provider-tab${local.provider === p.id ? ' active' : ''}`}
                  onClick={() => handleProviderChange(p.id)}
                >
                  <span className="provider-icon">{p.icon}</span>
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* API Key */}
          <div className="config-field">
            <label className="config-label">
              API Key
              <a href={apiKeyLink} target="_blank" rel="noreferrer" className="config-label-link">Get key →</a>
            </label>
            <div className="config-key-row">
              <input
                type={showKey ? 'text' : 'password'}
                className="config-input"
                placeholder={apiKeyPlaceholder}
                value={local.apiKey}
                onChange={(e) => set('apiKey', e.target.value)}
                spellCheck={false}
              />
              <button className="config-eye" onClick={() => setShowKey((v) => !v)}>
                {showKey ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
            <p className="config-hint">Stored only in localStorage. Never sent anywhere except the provider's API.</p>
          </div>

          {/* Model */}
          <div className="config-field">
            <label className="config-label">Model</label>
            <div className="config-model-grid">
              {currentModels.map((m) => (
                <button
                  key={m.id}
                  className={`config-model-card${!isCustomActive && local.model === m.id ? ' selected' : ''}`}
                  onClick={() => handleCardSelect(m.id)}
                >
                  <span className="model-name">{m.name}</span>
                  <span className="model-desc">{m.desc}</span>
                  <span className="model-cost">${m.inputCost}/M in · ${m.outputCost}/M out</span>
                </button>
              ))}
            </div>

            {/* Custom model ID input */}
            <div className="custom-model-row">
              <div className={`custom-model-wrap${isCustomActive ? ' active' : ''}`}>
                <span className="custom-model-prefix">Model ID</span>
                <input
                  type="text"
                  className="custom-model-input"
                  placeholder="Enter a custom model name…"
                  value={customModel}
                  onChange={handleCustomModelChange}
                  spellCheck={false}
                />
                {isCustomActive && (
                  <button
                    className="custom-model-clear"
                    onClick={() => { setCustomModel(''); set('model', DEFAULT_MODELS[local.provider]); }}
                    title="Clear custom model"
                  >×</button>
                )}
              </div>
            </div>
          </div>

          {/* Token limits */}
          <div className="config-field">
            <label className="config-label">Token Limits</label>

            <div className="token-sliders">
              {/* Input tokens */}
              <div className="token-slider-row">
                <div className="token-slider-header">
                  <span className="token-slider-label">Max Input Tokens</span>
                  <span className="config-value-badge">{(local.maxInputTokens || 32768).toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  className="config-range config-range--input"
                  min={1024} max={200000} step={1024}
                  value={local.maxInputTokens || 32768}
                  onChange={(e) => set('maxInputTokens', Number(e.target.value))}
                />
                <div className="config-range-labels"><span>1K</span><span>200K</span></div>
              </div>

              {/* Output tokens */}
              <div className="token-slider-row">
                <div className="token-slider-header">
                  <span className="token-slider-label">Max Output Tokens</span>
                  <span className="config-value-badge">{local.maxTokens.toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  className="config-range"
                  min={256} max={8192} step={256}
                  value={local.maxTokens}
                  onChange={(e) => set('maxTokens', Number(e.target.value))}
                />
                <div className="config-range-labels"><span>256</span><span>8,192</span></div>
              </div>

              {/* Total */}
              <div className="token-total">
                <span className="token-total-label">Total context budget</span>
                <span className="token-total-value">{totalTokens.toLocaleString()} tokens</span>
              </div>
            </div>
          </div>

          {/* Temperature */}
          <div className="config-field">
            <label className="config-label">
              Temperature
              <span className="config-value-badge">{local.temperature.toFixed(1)}</span>
            </label>
            <input
              type="range"
              className="config-range"
              min={0} max={1} step={0.1}
              value={local.temperature}
              onChange={(e) => set('temperature', Number(e.target.value))}
            />
            <div className="config-range-labels"><span>0 — Precise</span><span>1 — Creative</span></div>
          </div>

        </div>

        <div className="config-footer">
          <button className="config-cancel" onClick={onClose}>Cancel</button>
          <button className={`config-save${saved ? ' config-save--ok' : ''}`} onClick={handleSave}>
            {saved ? '✓ Saved' : 'Save Settings'}
          </button>
        </div>

      </div>
    </div>
  );
}

function GearIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}
function EyeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function EyeOffIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}
