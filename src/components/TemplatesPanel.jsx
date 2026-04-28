import { useState } from 'react';
import { BUILTIN_TEMPLATES } from '../utils/templates.js';
import './TemplatesPanel.css';

function truncate(str, len) {
  if (!str) return '';
  return str.length <= len ? str : str.slice(0, len).trimEnd() + '…';
}

export default function TemplatesPanel({ templates, currentPrompt, onApply, onSave, onDelete, onClose }) {
  const [saveName, setSaveName] = useState('');
  const [saved, setSaved]       = useState(false);

  function handleSave() {
    if (!currentPrompt.trim()) return;
    onSave(saveName || 'Untitled template', currentPrompt);
    setSaveName('');
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <div className="tp-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tp-panel">

        <div className="tp-header">
          <h2 className="tp-title"><TemplateIcon /> Prompt Templates</h2>
          <button className="tp-close" onClick={onClose}>×</button>
        </div>

        {/* Save current prompt */}
        <div className="tp-save-section">
          <div className="tp-save-label">Save current prompt as template</div>
          <div className="tp-save-row">
            <input
              className="tp-save-input"
              placeholder="Template name…"
              value={saveName}
              onChange={e => setSaveName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
            />
            <button
              className={`tp-save-btn${saved ? ' saved' : ''}`}
              onClick={handleSave}
              disabled={!currentPrompt.trim()}
            >
              {saved ? <><CheckIcon /> Saved!</> : 'Save'}
            </button>
          </div>
          {!currentPrompt.trim() && (
            <p className="tp-save-hint">Write a prompt in the editor first.</p>
          )}
        </div>

        <div className="tp-body">

          {/* User templates */}
          {templates.length > 0 && (
            <section className="tp-section">
              <div className="tp-section-title">Your Templates</div>
              <div className="tp-list">
                {[...templates].reverse().map(t => (
                  <TemplateCard
                    key={t.id}
                    template={t}
                    onApply={() => { onApply(t.content); onClose(); }}
                    onDelete={() => onDelete(t.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Built-in starters */}
          <section className="tp-section">
            <div className="tp-section-title">Starter Templates</div>
            <div className="tp-list">
              {BUILTIN_TEMPLATES.map(t => (
                <TemplateCard
                  key={t.id}
                  template={t}
                  onApply={() => { onApply(t.content); onClose(); }}
                />
              ))}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}

function TemplateCard({ template, onApply, onDelete }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="tp-card">
      <div className="tp-card-head">
        <span className="tp-card-name">{template.name}</span>
        <div className="tp-card-actions">
          <button className="tp-card-btn tp-card-btn--preview" onClick={() => setExpanded(v => !v)}>
            {expanded ? 'Hide' : 'Preview'}
          </button>
          <button className="tp-card-btn tp-card-btn--apply" onClick={onApply}>
            Apply →
          </button>
          {onDelete && (
            <button className="tp-card-btn tp-card-btn--delete" onClick={onDelete} title="Delete">
              <TrashIcon />
            </button>
          )}
        </div>
      </div>
      {!expanded && (
        <p className="tp-card-preview">{truncate(template.content, 120)}</p>
      )}
      {expanded && (
        <pre className="tp-card-full">{template.content}</pre>
      )}
    </div>
  );
}

function TemplateIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
      <polyline points="10 9 9 9 8 9"/>
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
      <path d="M10 11v6"/><path d="M14 11v6"/>
      <path d="M9 6V4h6v2"/>
    </svg>
  );
}
