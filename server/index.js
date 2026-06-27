import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';

const PORT = process.env.PORT || 3000;
const MAX_CODE_LENGTH = 8000;

const openai = new OpenAI({
  apiKey: process.env.NVIDIA_API_KEY,
  baseURL: 'https://integrate.api.nvidia.com/v1',
});

const app = express();
app.use(cors());
app.use(express.json({ limit: '200kb' }));

const SYSTEM_PROMPT = `You are an expert code reviewer embedded in a browser extension.
Given a snippet of code (often missing surrounding context), explain in plain language:
1. What it does.
2. Any bugs, edge cases, or code smells you notice.
3. One concrete improvement, if relevant.
Keep the explanation under 200 words. Do not restate the code verbatim.`;

app.post('/api/explain', async (req, res) => {
  const { code } = req.body || {};

  if (typeof code !== 'string' || code.trim().length === 0) {
    return res.status(400).json({ error: 'Missing "code" field.' });
  }
  if (code.length > MAX_CODE_LENGTH) {
    return res.status(400).json({ error: `Code too long (max ${MAX_CODE_LENGTH} chars).` });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'nvidia/nemotron-3-ultra-550b-a55b',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: code },
      ],
      temperature: 0.3,
      top_p: 0.95,
      max_tokens: 1024,
      reasoning_budget: 2048,
      chat_template_kwargs: { enable_thinking: true },
      stream: false,
    });

    const message = completion.choices[0]?.message;
    res.json({
      explanation: message?.content?.trim() || '',
      reasoning: message?.reasoning_content?.trim() || null,
    });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Failed to reach the model API.' });
  }
});

app.get('/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`code-explainer server listening on http://localhost:${PORT}`);
});
