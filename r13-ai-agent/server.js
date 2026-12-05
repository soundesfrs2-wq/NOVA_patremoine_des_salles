import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMaintenanceAgent } from './agent.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), 'public')));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.post('/api/agent', async (req, res) => {
  try {
    const { prompt } = req.body;
    const reply = await runMaintenanceAgent(ai, prompt || 'نظم تذاكر الصيانة الحالية');
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});
app.get('/api/models', async (req, res) => {
  try {
    const pager = await ai.models.list();
    const models = [];
    for await (const m of pager) {
      models.push(m.name);
    }
    res.json({ models });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


const port = Number(process.env.PORT) || 3001;

app.listen(port, () => {
  console.log(`Agent R13 running on http://localhost:${port}`);
});
