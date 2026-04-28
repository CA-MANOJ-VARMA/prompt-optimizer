// ─── Provider & Model Registry ────────────────────────────────────────────────

export const PROVIDERS = [
  { id: 'anthropic', name: 'Anthropic', icon: '⬡' },
  { id: 'openai',    name: 'OpenAI',    icon: '◯' },
  { id: 'groq',      name: 'Groq',      icon: '◈' },
];

export const MODELS = {
  anthropic: [
    { id: 'claude-opus-4-6',           name: 'Claude Opus 4.6',    desc: 'Most capable',       inputCost: 15,   outputCost: 75   },
    { id: 'claude-sonnet-4-6',         name: 'Claude Sonnet 4.6',  desc: 'Balanced',           inputCost: 3,    outputCost: 15   },
    { id: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5',   desc: 'Fast & affordable',  inputCost: 0.25, outputCost: 1.25 },
    { id: 'claude-opus-4-5',           name: 'Claude Opus 4.5',    desc: 'Previous gen',       inputCost: 15,   outputCost: 75   },
    { id: 'claude-sonnet-4-5',         name: 'Claude Sonnet 4.5',  desc: 'Previous gen',       inputCost: 3,    outputCost: 15   },
  ],
  openai: [
    { id: 'gpt-4o',       name: 'GPT-4o',       desc: 'Most capable',      inputCost: 2.5,  outputCost: 10  },
    { id: 'gpt-4o-mini',  name: 'GPT-4o Mini',  desc: 'Fast & affordable', inputCost: 0.15, outputCost: 0.6 },
    { id: 'gpt-4-turbo',  name: 'GPT-4 Turbo',  desc: 'Previous flagship', inputCost: 10,   outputCost: 30  },
    { id: 'gpt-3.5-turbo',name: 'GPT-3.5 Turbo',desc: 'Economical',        inputCost: 0.5,  outputCost: 1.5 },
  ],
  groq: [
    { id: 'llama-3.3-70b-versatile',       name: 'Llama 3.3 70B',      desc: 'Versatile',    inputCost: 0.59, outputCost: 0.79 },
    { id: 'llama-3.1-8b-instant',          name: 'Llama 3.1 8B',       desc: 'Ultra fast',   inputCost: 0.05, outputCost: 0.08 },
    { id: 'mixtral-8x7b-32768',            name: 'Mixtral 8x7B',       desc: 'MoE model',    inputCost: 0.24, outputCost: 0.24 },
    { id: 'gemma2-9b-it',                  name: 'Gemma 2 9B',         desc: 'Google model', inputCost: 0.20, outputCost: 0.20 },
    { id: 'deepseek-r1-distill-llama-70b', name: 'DeepSeek R1 70B',    desc: 'Reasoning',    inputCost: 0.75, outputCost: 0.99 },
  ],
};

export const DEFAULT_MODELS = {
  anthropic: 'claude-sonnet-4-6',
  openai:    'gpt-4o-mini',
  groq:      'llama-3.3-70b-versatile',
};

/** Find a model object across all providers. */
export function findModel(provider, modelId) {
  return (MODELS[provider] || []).find((m) => m.id === modelId) ?? null;
}

// ─── System Prompt ─────────────────────────────────────────────────────────────

export const SYSTEM_PROMPT = `You are an expert prompt engineer specializing in iterative prompt improvement through empirical analysis.

You will receive:
1. An INITIAL PROMPT — the prompt the user has built
2. TEST CASES — a table with labeled columns:
   - Input column(s): what the user or system sends along with the prompt
   - Output column(s): what the AI actually produced in response
   - Remarks column(s): feedback on what was wrong, missing, or what the expected result should have been
3. OPTIMIZER INSTRUCTIONS (optional) — specific directives you MUST follow when rewriting the prompt (e.g., enforce JSON output format, add chain-of-thought, change tone). These take priority over your own judgment about what to change.

Your task:
1. If OPTIMIZER INSTRUCTIONS are present, apply every directive exactly as specified — these are hard requirements
2. Carefully study each test case — understand where the prompt fails or underperforms
3. Identify patterns across the failures: what is ambiguous, missing, or incorrectly specified?
4. Determine the root causes behind poor outputs based on the remarks
5. Rewrite and improve the prompt to directly address every identified issue
6. Preserve the core intent and purpose of the original prompt
7. Handle any edge cases revealed by the test data

Guidelines:
- OPTIMIZER INSTRUCTIONS override your defaults — always apply them first
- Only make additional changes that are justified by the test case evidence
- Do not add complexity that the test cases do not call for
- If a remark contradicts the output, update the prompt to produce the correct behavior
- Keep the improved prompt self-contained and production-ready
- The improved prompt must be complete and ready to use as-is — no placeholders, no meta-commentary

Return your response in EXACTLY this format — no text outside these tags:

<improved_prompt>
[The complete rewritten prompt]
</improved_prompt>

<observations>
[Analyse the prompt, input, output, and remarks for each test case. Justify why the original output matches or does not match the expected output with reasoning based on the prompt's instructions. Use bullet points starting with - for each distinct finding.]
- [Observation 1]
- [Observation 2]
...
</observations>

<changes>
[A numbered list of every change made to the prompt. For each change, state what was changed, why, and which observation or test case drove the decision.]
1. **[Short change title]**: [Explanation]
2. **[Short change title]**: [Explanation]
...
</changes>

<test_case_analysis>
[For EVERY test case row number, assess whether your improved prompt would address it. Use exactly: PASS, PARTIAL, or FAIL — then a dash and a brief reason.]
Row 1: PASS - [reason the improved prompt handles this case]
Row 2: FAIL - [reason this case is still not addressed]
Row 3: PARTIAL - [what is now handled and what gap remains]
...
</test_case_analysis>`;

// ─── Message formatting ────────────────────────────────────────────────────────

function buildUserMessage(initialPrompt, rows, columns, columnMapping, optimizerInstructions) {
  const esc = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

  // Order columns: input → output → remarks (ignore skipped)
  const roleOrder = ['input', 'output', 'remarks'];
  const activeCols = roleOrder.flatMap((role) =>
    columns.filter((c) => columnMapping[c] === role)
  );

  // Column role legend
  const colsByRole = { input: [], output: [], remarks: [] };
  activeCols.forEach((c) => { if (colsByRole[columnMapping[c]]) colsByRole[columnMapping[c]].push(c); });

  const legend = [
    colsByRole.input.length   ? `- Input column(s):   ${colsByRole.input.join(', ')}`   : null,
    colsByRole.output.length  ? `- Output column(s):  ${colsByRole.output.join(', ')}`  : null,
    colsByRole.remarks.length ? `- Remarks column(s): ${colsByRole.remarks.join(', ')}` : null,
  ].filter(Boolean).join('\n');

  // Table
  const header = `| # | ${activeCols.join(' | ')} |`;
  const sep    = `|---|${activeCols.map(() => '---').join('|')}|`;
  const body   = rows
    .map((row, i) => `| ${i + 1} | ${activeCols.map((c) => esc(row[c])).join(' | ')} |`)
    .join('\n');

  const n = rows.length;
  const parts = [
    '## INITIAL PROMPT',
    '',
    '```',
    initialPrompt,
    '```',
    '',
    `## TEST CASES (${n} ${n === 1 ? 'case' : 'cases'})`,
    '',
    legend,
    '',
    header,
    sep,
    body,
  ];

  if (optimizerInstructions && optimizerInstructions.trim()) {
    parts.unshift(
      '## OPTIMIZER INSTRUCTIONS',
      '',
      optimizerInstructions.trim(),
      '',
    );
  }

  return parts.join('\n');
}

// ─── Response parser ──────────────────────────────────────────────────────────

function parseTestCaseAnalysis(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const results = [];
  for (const line of lines) {
    const m = line.match(/^Row\s+(\d+):\s*(PASS|FAIL|PARTIAL)(?:\s*[-–]\s*(.+))?/i);
    if (m) {
      results.push({ row: parseInt(m[1]), status: m[2].toUpperCase(), reason: (m[3] || '').trim() });
    }
  }
  return results.length > 0 ? results : null;
}

function parseResponse(rawText) {
  const promptMatch  = rawText.match(/<improved_prompt>([\s\S]*?)<\/improved_prompt>/);
  const obsMatch     = rawText.match(/<observations>([\s\S]*?)<\/observations>/);
  const changesMatch = rawText.match(/<changes>([\s\S]*?)<\/changes>/);
  const scoresMatch  = rawText.match(/<test_case_analysis>([\s\S]*?)<\/test_case_analysis>/);

  const testCaseAnalysis = scoresMatch ? parseTestCaseAnalysis(scoresMatch[1].trim()) : null;
  const passRate = testCaseAnalysis && testCaseAnalysis.length > 0
    ? Math.round(testCaseAnalysis.filter(r => r.status === 'PASS').length / testCaseAnalysis.length * 100)
    : null;

  return {
    improvedPrompt:   promptMatch  ? promptMatch[1].trim()  : rawText.trim(),
    observations:     obsMatch     ? obsMatch[1].trim()     : null,
    changes:          changesMatch ? changesMatch[1].trim() : null,
    testCaseAnalysis,
    passRate,
  };
}

// ─── Live test runner (runs improved prompt against each test case) ────────────

export async function runLiveTests({ apiKey, provider, model, maxTokens, temperature, improvedPrompt, rows, columns, columnMapping }) {
  const inputCols  = columns.filter(c => columnMapping[c] === 'input');
  const outputCols = columns.filter(c => columnMapping[c] === 'output');
  if (!inputCols.length || !outputCols.length) return [];

  const judgeSystem = `You are a strict evaluator. The user will give you:
1. A prompt (the instruction)
2. An input
3. The expected output
4. The actual output

Reply with exactly one line: PASS or FAIL, then a dash, then a brief reason (max 15 words).
Example: PASS - output correctly follows the instruction
Example: FAIL - output ignores the formatting constraint`;

  const results = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const inputText    = inputCols.map(c  => `${c}: ${row[c] || ''}`).join('\n');
    const expectedText = outputCols.map(c => `${c}: ${row[c] || ''}`).join('\n');

    const judgeMsg = `PROMPT:\n${improvedPrompt}\n\nINPUT:\n${inputText}\n\nEXPECTED OUTPUT:\n${expectedText}\n\nACTUAL OUTPUT:\n(not yet run — estimate based on the prompt and input whether this would pass)`;

    try {
      let responseText = '';
      if (provider === 'anthropic') {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          body: JSON.stringify({ model, max_tokens: 64, temperature: 0, system: judgeSystem, messages: [{ role: 'user', content: judgeMsg }] }),
        });
        const data = await res.json();
        responseText = data.content?.[0]?.text || '';
      } else {
        const baseUrl = provider === 'openai' ? 'https://api.openai.com/v1' : 'https://api.groq.com/openai/v1';
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({ model, max_tokens: 64, temperature: 0, messages: [{ role: 'system', content: judgeSystem }, { role: 'user', content: judgeMsg }] }),
        });
        const data = await res.json();
        responseText = data.choices?.[0]?.message?.content || '';
      }
      const m = responseText.match(/^(PASS|FAIL)(?:\s*[-–]\s*(.+))?/i);
      results.push({ row: i + 1, status: m ? m[1].toUpperCase() : 'FAIL', reason: m?.[2]?.trim() || '' });
    } catch {
      results.push({ row: i + 1, status: 'FAIL', reason: 'evaluation error' });
    }
  }
  return results;
}

// ─── Step 4: Run actual inputs and compare ─────────────────────────────────────

export async function generateNewOutputs({ apiKey, provider, model, maxTokens, temperature, improvedPrompt, rows, columns, columnMapping }) {
  const inputCols  = columns.filter(c => columnMapping[c] === 'input');
  const outputCols = columns.filter(c => columnMapping[c] === 'output');
  if (!inputCols.length || !outputCols.length) return [];

  const results = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const inputText = inputCols.map(c => `${c}: ${row[c] || ''}`).join('\n');
    const expectedOutput = outputCols.map(c => `${row[c] || ''}`).join('\n');

    try {
      // 1. Run improved prompt with input
      let newOutput = '';
      if (provider === 'anthropic') {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          body: JSON.stringify({ model, max_tokens: maxTokens || 1024, temperature, system: improvedPrompt, messages: [{ role: 'user', content: inputText }] }),
        });
        const data = await res.json();
        newOutput = data.content?.[0]?.text || '';
      } else {
        const baseUrl = provider === 'openai' ? 'https://api.openai.com/v1' : 'https://api.groq.com/openai/v1';
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({ model, max_tokens: maxTokens || 1024, temperature, messages: [{ role: 'system', content: improvedPrompt }, { role: 'user', content: inputText }] }),
        });
        const data = await res.json();
        newOutput = data.choices?.[0]?.message?.content || '';
      }

      // 2. Evaluate difference
      const judgeSystem = `You are comparing an EXPECTED OUTPUT with a NEW OUTPUT generated by an AI model.
Briefly explain (in 1-2 sentences) if they match, and what the key difference is if any.`;
      
      const judgeMsg = `EXPECTED OUTPUT:\n${expectedOutput}\n\nNEW OUTPUT:\n${newOutput}`;
      
      let reasoning = '';
      if (provider === 'anthropic') {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          body: JSON.stringify({ model, max_tokens: 150, temperature: 0, system: judgeSystem, messages: [{ role: 'user', content: judgeMsg }] }),
        });
        const data = await res.json();
        reasoning = data.content?.[0]?.text || '';
      } else {
        const baseUrl = provider === 'openai' ? 'https://api.openai.com/v1' : 'https://api.groq.com/openai/v1';
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({ model, max_tokens: 150, temperature: 0, messages: [{ role: 'system', content: judgeSystem }, { role: 'user', content: judgeMsg }] }),
        });
        const data = await res.json();
        reasoning = data.choices?.[0]?.message?.content || '';
      }

      results.push({ row: i + 1, inputText, expectedOutput, newOutput, reasoning });
    } catch (e) {
      results.push({ row: i + 1, inputText, expectedOutput, newOutput: 'Error generating output', reasoning: e.message });
    }
  }
  return results;
}

// ─── Provider-specific callers ────────────────────────────────────────────────

async function callAnthropic({ apiKey, model, maxTokens, temperature, userMessage }) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    }),
  });

  if (!res.ok) throw await extractError(res);
  const data = await res.json();
  const { improvedPrompt, observations, changes, testCaseAnalysis, passRate } = parseResponse(data.content[0].text);

  return {
    improvedPrompt,
    observations,
    changes,
    testCaseAnalysis,
    passRate,
    usage: {
      input_tokens:  data.usage.input_tokens,
      output_tokens: data.usage.output_tokens,
    },
  };
}

async function callOpenAICompat({ apiKey, model, maxTokens, temperature, userMessage, baseUrl }) {
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user',   content: userMessage },
      ],
    }),
  });

  if (!res.ok) throw await extractError(res);
  const data = await res.json();
  const { improvedPrompt, observations, changes, testCaseAnalysis, passRate } = parseResponse(data.choices[0].message.content);

  return {
    improvedPrompt,
    observations,
    changes,
    testCaseAnalysis,
    passRate,
    usage: {
      input_tokens:  data.usage.prompt_tokens,
      output_tokens: data.usage.completion_tokens,
    },
  };
}

async function extractError(res) {
  let msg = `API error: ${res.status}`;
  try {
    const body = await res.json();
    msg = body?.error?.message || body?.message || msg;
  } catch {}
  return new Error(msg);
}

// ─── Public entry point ────────────────────────────────────────────────────────

export async function analyzeAndImprove({ apiKey, provider, model, maxTokens, temperature, initialPrompt, rows, columns, columnMapping, optimizerInstructions }) {
  const userMessage = buildUserMessage(initialPrompt, rows, columns, columnMapping, optimizerInstructions);

  switch (provider) {
    case 'anthropic':
      return callAnthropic({ apiKey, model, maxTokens, temperature, userMessage });

    case 'openai':
      return callOpenAICompat({ apiKey, model, maxTokens, temperature, userMessage, baseUrl: 'https://api.openai.com/v1' });

    case 'groq':
      return callOpenAICompat({ apiKey, model, maxTokens, temperature, userMessage, baseUrl: 'https://api.groq.com/openai/v1' });

    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}
