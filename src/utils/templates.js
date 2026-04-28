const TEMPLATES_KEY = 'prompt-optimizer-templates';

export const BUILTIN_TEMPLATES = [
  {
    id: 'builtin-classifier',
    name: 'Text Classifier',
    builtin: true,
    content: `Classify the following text into one of these categories: [CATEGORY_A], [CATEGORY_B], [CATEGORY_C].

Rules:
- Return only the category name, nothing else
- If the text fits multiple categories, choose the most specific one
- If the text does not fit any category, return "UNKNOWN"

Text: {{input}}`,
  },
  {
    id: 'builtin-extractor',
    name: 'Information Extractor',
    builtin: true,
    content: `Extract the following fields from the text below. Return a JSON object with these exact keys: [field1], [field2], [field3].

Rules:
- Use null for any field that is not present in the text
- Do not add extra fields
- Return only valid JSON, no explanation

Text: {{input}}`,
  },
  {
    id: 'builtin-summarizer',
    name: 'Summarizer',
    builtin: true,
    content: `Summarize the following text in 2-3 sentences. The summary must:
- Capture the main point
- Be written in third person
- Not include opinions or analysis

Text: {{input}}`,
  },
  {
    id: 'builtin-qa',
    name: 'Q&A Responder',
    builtin: true,
    content: `You are a helpful assistant. Answer the user's question accurately and concisely.

Rules:
- If you don't know the answer, say "I don't know" rather than guessing
- Keep answers under 3 sentences unless more detail is explicitly requested
- Use plain language, avoid jargon

Question: {{input}}`,
  },
];

export function loadTemplates() {
  try {
    const saved = localStorage.getItem(TEMPLATES_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function saveTemplates(templates) {
  try {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
  } catch {}
}

export function addTemplate(templates, name, content) {
  const t = { id: Date.now(), name: name.trim() || 'Unnamed', content, created: Date.now() };
  const updated = [...templates, t];
  saveTemplates(updated);
  return updated;
}

export function deleteTemplate(templates, id) {
  const updated = templates.filter(t => t.id !== id);
  saveTemplates(updated);
  return updated;
}
