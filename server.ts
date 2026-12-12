import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '25mb' }));

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('مفتاح GEMINI_API_KEY غير مُعدّ في إعدادات البيئة (Settings > Secrets).');
  }
  return key;
}

function createMainClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: getApiKey(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function createDecisionsClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: getApiKey(),
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleApiError(res: express.Response, err: unknown) {
  console.error('[Gemini API Error]', err);
  const message =
    err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي.';
  const status =
    typeof (err as { status?: number })?.status === 'number'
      ? (err as { status: number }).status
      : 500;
  res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

// In-memory cache for item text embeddings to reduce redundant calls
const embeddingCache = new Map<string, number[]>();

// 1. Deep Thinking Mode (gemini-4-carbon + ThinkingLevel.HIGH, no maxOutputTokens)
app.post('/api/ai/deep-think', async (req, res) => {
  try {
    const { question, subject } = req.body as { question?: string; subject?: string };
    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'يرجى كتابة السؤال أو المسألة أولاً.' });
    }
    const ai = createMainClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-carbon',
      contents: `المادة الدراسية: ${subject || 'عام'}\n\nالسؤال أو المسألة:\n${question.trim()}`,
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
        systemInstruction:
          'أنت معلم خبير وصبور تساعد الطالب آسر في تطبيق "نية" للمذاكرة. قدّم تحليلاً منطقياً عميقاً وخطوات واضحة ومنظمة بالعربية الفصحى السلسة، مع تلخيص الفكرة الأساسية في النهاية.',
      },
    });
    res.json({ answer: response.text || 'لم يتم استلام إجابة.' });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 2. Analyze Study Image (gemini-4-neon)
app.post('/api/ai/analyze-image', async (req, res) => {
  try {
    const { imageBase64, mimeType, prompt, subject } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      prompt?: string;
      subject?: string;
    };
    if (!imageBase64 || !mimeType) {
      return res.status(400).json({ error: 'يرجى رفع صورة لتحليلها.' });
    }
    const ai = createMainClient();
    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const response = await ai.models.generateContent({
      model: 'gemini-4-neon',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          {
            text:
              (prompt && prompt.trim()) ||
              `حلل هذه الصورة الدراسية في مادة (${subject || 'عام'}) بالتفصيل باللغة العربية: استخرج المفاهيم الأساسية، اشرح الخطوات أو الرسوم الموجودة، واقترح 3 مهام مذاكرة عملية بناءً عليها.`,
          },
        ],
      },
      config: {
        systemInstruction:
          'أنت مساعد دراسي ذكي في تطبيق "نية". حلل الصور التعليمية (صفحات كتب، مسائل رياضية، خرائط، رسوم علمية، ملاحظات بخط اليد) بدقة ووضوح باللغة العربية المنظمة.',
      },
    });
    res.json({ analysis: response.text || 'تعذر استخراج تحليل من الصورة.' });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 3. Fast & General Study Intelligence (gemini-3.5-flash-lite & gemini-4-hydrogen)
app.post('/api/ai/study-assist', async (req, res) => {
  try {
    const { mode, goal, subject, prompt } = req.body as {
      mode?: 'fast-tasks' | 'general';
      goal?: string;
      subject?: string;
      prompt?: string;
    };
    const ai = createMainClient();

    if (mode === 'fast-tasks') {
      if (!goal || !goal.trim()) {
        return res.status(400).json({ error: 'يرجى كتابة هدف الجلسة لتقسيمه إلى مهام.' });
      }
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: `المادة: ${subject || 'عام'}\nهدف المذاكرة: ${goal.trim()}\nقسّم هذا الهدف إلى 3 إلى 5 مهام مذاكرة قصيرة وواضحة ومرتبة تسلسلياً باللغة العربية لتناسب جلسات بومودورو.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tasks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'قائمة المهام المرتبة باللغة العربية',
              },
            },
            required: ['tasks'],
          },
        },
      });
      const parsed = JSON.parse((response.text || '{"tasks":[]}').trim()) as { tasks?: string[] };
      return res.json({ tasks: parsed.tasks ?? [] });
    }

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: 'يرجى كتابة طلبك أولاً.' });
    }
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `المادة: ${subject || 'عام'}\n\n${prompt.trim()}`,
      config: {
        systemInstruction:
          'أنت مساعد مذاكرة ودود وعملي في تطبيق "نية" يساعد الطالب آسر على التلخيص وصناعة بطاقات مراجعة وأسئلة تدريبية باللغة العربية الواضحة.',
      },
    });
    res.json({ result: response.text || '' });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 4. High-Quality Image Generation (gemini-nano-banana-3 with 1K, 2K, 4K)
app.post('/api/ai/generate-art', async (req, res) => {
  try {
    const { prompt, imageSize = '1K', aspectRatio = '1:1' } = req.body as {
      prompt?: string;
      imageSize?: '1K' | '2K' | '4K';
      aspectRatio?: string;
    };
    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: 'يرجى كتابة وصف للصورة المطلوبة.' });
    }
    const validSize: '1K' | '2K' | '4K' =
      imageSize === '2K' || imageSize === '4K' ? imageSize : '1K';
    const ai = createMainClient();

    const response = await ai.models.generateContent({
      model: 'gemini-nano-banana-3',
      contents: {
        parts: [
          {
            text: `Cozy 2D hand-illustrated storybook studio art style, crisp clean dark-umber outlines, warm soft colors, diffused studio lighting, charming educational aesthetic: ${prompt.trim()}`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio,
          imageSize: validSize,
        },
      },
    });

    let imageUrl: string | null = null;
    let noteText = '';
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.thought) continue;
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType ?? 'image/png';
        imageUrl = `data:${mime};base64,${part.inlineData.data}`;
      } else if (part.text) {
        noteText += part.text;
      }
    }

    if (!imageUrl) {
      return res.status(502).json({ error: 'لم يتم توليد صورة في الاستجابة، حاول صياغة وصف آخر.' });
    }
    res.json({ imageUrl, imageSize: validSize, noteText });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 5. Smart Semantic & Multimodal Search / Match (gemini-embedding-2)
app.post('/api/ai/semantic-match', async (req, res) => {
  try {
    const { queryText, imageBase64, mimeType, candidates } = req.body as {
      queryText?: string;
      imageBase64?: string;
      mimeType?: string;
      candidates?: Array<{ id: string; text: string }>;
    };

    if (!candidates || !Array.isArray(candidates) || candidates.length === 0) {
      return res.status(400).json({ error: 'لا توجد عناصر للبحث فيها.' });
    }
    if (!queryText?.trim() && !imageBase64) {
      return res.status(400).json({ error: 'يرجى إدخال نص بحث أو رفع صورة للمطابقة الذكية.' });
    }

    const ai = createMainClient();

    // Build multimodal or text query content
    const queryContents: Array<string | { inlineData: { data: string; mimeType: string } }> = [];
    if (queryText?.trim()) {
      queryContents.push(queryText.trim());
    }
    if (imageBase64 && mimeType) {
      const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      queryContents.push({
        inlineData: { data: cleanBase64, mimeType },
      });
    }

    const queryEmbedRes = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: queryContents.length === 1 ? queryContents[0] : queryContents,
    });

    const queryVec = queryEmbedRes.embeddings?.[0]?.values;
    if (!queryVec) {
      return res.status(502).json({ error: 'تعذر توليد متجه التضمين للاستعلام.' });
    }

    // Embed any uncached candidates in batches
    const uncached = candidates.filter((c) => !embeddingCache.has(c.text));
    const BATCH_SIZE = 25;
    for (let i = 0; i < uncached.length; i += BATCH_SIZE) {
      const slice = uncached.slice(i, i + BATCH_SIZE);
      const batchRes = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: slice.map((s) => s.text),
      });
      const vectors = batchRes.embeddings ?? [];
      slice.forEach((item, idx) => {
        const vec = vectors[idx]?.values;
        if (vec) embeddingCache.set(item.text, vec);
      });
    }

    const scored = candidates
      .map((c) => {
        const vec = embeddingCache.get(c.text);
        const similarity = vec ? cosineSimilarity(queryVec, vec) : 0;
        return {
          id: c.id,
          similarity: Math.round(similarity * 1000) / 10, // percentage 0..100
        };
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 12);

    res.json({ matches: scored });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 6. Autonomous Deep Research Agent (deep-research-preview-04-2026 via Interactions API)
app.post('/api/ai/deep-research', async (req, res) => {
  try {
    const { topic, subject } = req.body as { topic?: string; subject?: string };
    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: 'يرجى كتابة موضوع البحث العلمي أو الدراسي.' });
    }
    const ai = createMainClient();
    const prompt = `قم ببحث معمّق وموثّق بالمصادر باللغة العربية حول الموضوع التالي في مادة (${subject || 'عام'}):
"${topic.trim()}"

نظّم التقرير الدراسي بالعناوين التالية:
1. ملخص تنفيذي مبسّط
2. المحاور والمفاهيم الأساسية
3. أمثلة تطبيقية وحقائق موثقة
4. أسئلة مراجعة سريعة للطالب
5. المصادر والمراجع`;

    const interaction = await ai.interactions.create({
      agent: 'deep-research-preview-04-2026',
      input: prompt,
      background: true,
      agent_config: {
        type: 'deep-research',
        thinking_summaries: 'auto',
      },
    });

    res.json({
      interactionId: interaction.id,
      status: interaction.status ?? 'in_progress',
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

app.get('/api/ai/deep-research/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const ai = createMainClient();
    const interaction = await ai.interactions.get(id);

    let fullReport = '';
    const progressSteps: Array<{ kind: string; text: string }> = [];

    const steps = (interaction as unknown as { steps?: Array<Record<string, unknown>> }).steps ?? [];
    for (const step of steps) {
      const stepType = String(step.type ?? '');
      if (stepType === 'thought') {
        const summaryArr = step.summary as Array<{ text?: string }> | undefined;
        const summaryText = Array.isArray(summaryArr)
          ? summaryArr.map((c) => c.text ?? '').join('')
          : '';
        if (summaryText.trim()) {
          progressSteps.push({ kind: 'thought', text: summaryText.trim() });
        }
      } else if (stepType === 'google_search_call') {
        const queries = (step.arguments as { queries?: string[] } | undefined)?.queries;
        const qText = Array.isArray(queries) ? queries.join(' · ') : 'البحث في المصادر الموثوقة';
        progressSteps.push({ kind: 'search', text: qText });
      } else if (stepType === 'url_context_call') {
        progressSteps.push({ kind: 'read', text: 'قراءة وتحليل محتوى المصادر' });
      } else if (stepType === 'model_output') {
        const contentArr = step.content as Array<{ type?: string; text?: string }> | undefined;
        if (Array.isArray(contentArr)) {
          for (const item of contentArr) {
            if (item.type === 'text' && item.text) {
              fullReport += item.text;
            }
          }
        }
      }
    }

    res.json({
      id: interaction.id,
      status: interaction.status,
      progressSteps: progressSteps.slice(-12),
      fullReport,
      error: (interaction as unknown as { error?: unknown }).error ?? null,
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 7. Sort, Score & Decide (gemini-decision-1 via Decisions API with apiVersion: 'v1beta')
app.post('/api/ai/decide', async (req, res) => {
  try {
    const { goalText, tasks } = req.body as { goalText?: string; tasks?: string[] };
    const combinedInput = [
      goalText ? `هدف الجلسة: ${goalText}` : '',
      tasks && tasks.length ? `المهام المخططة:\n- ${tasks.join('\n- ')}` : '',
    ]
      .filter(Boolean)
      .join('\n\n')
      .trim();

    if (!combinedInput) {
      return res.status(400).json({ error: 'يرجى كتابة هدف الجلسة أو المهام لتقييمها.' });
    }

    const decisionsAi = createDecisionsClient();
    const rubricCriteria = [
      'هدف عام جداً وغير محدد ولا يحتوي على خطوات واضحة.',
      'هدف مقبول لكنه يحتاج إلى تقسيم أدق إلى مهام قابلة للقياس.',
      'خطة جيدة وواضحة ومناسبة لجلسة بومودورو منظمة.',
      'خطة ممتازة ومحددة بدقة مع خطوات متسلسلة وقابلة للإنجاز الكامل.',
    ];

    const result = await decisionsAi.decisions.create({
      model: 'gemini-decision-1',
      input: combinedInput,
      questions: {
        is_actionable: {
          type: 'noul',
          instructions:
            'Is this study session plan concrete, specific, and immediately actionable for a focused Pomodoro study session?',
          criteria: {
            true_description: 'Specifies concrete chapters, exercises, topics, or measurable steps.',
            false_description: 'Vague or generic wish like "study a bit" with no clear target.',
          },
        },
        recommended_subject: {
          type: 'choice',
          instructions: 'Which school subject does this study goal best belong to?',
          criteria: {
            arabic: 'اللغة العربية والنحو والبلاغة والقراءة والتعبير.',
            english: 'English language, grammar, vocabulary, reading, writing.',
            math: 'الرياضيات والحساب والجبر والهندسة والمعادلات.',
            science: 'العلوم والفيزياء والكيمياء والأحياء والتجارب العلمية.',
            ict: 'الحاسب الآلي والبرمجة وتكنولوجيا المعلومات والشبكات.',
            religion: 'التربية الدينية والقرآن والحديث والفقه والسيرة.',
            egypt_social: 'الدراسات الاجتماعية المصرية وتاريخ وجغرافية مصر.',
            saudi_social: 'الدراسات الاجتماعية السعودية وتاريخ وجغرافية المملكة العربية السعودية.',
            other: 'أي مادة أو مهارة أخرى خارج المواد الثمانية السابقة.',
          },
        },
        clarity_score: {
          type: 'score',
          instructions: 'Rate the clarity, organization, and realism of this Pomodoro study plan.',
          criteria: rubricCriteria,
        },
      },
    });

    if (!result.answers) {
      return res.status(400).json({
        error: 'تعذر تقييم النص المدخل. يرجى التأكد من وضوح الهدف والمهام.',
        promptFeedback: result.prompt_feedback,
      });
    }

    const isActionable = result.answers.is_actionable;
    const subjectChoice = result.answers.recommended_subject;
    const clarityScore = result.answers.clarity_score;

    res.json({
      isActionable:
        isActionable?.type === 'noul'
          ? { probability: isActionable.noul, confidence: isActionable.confidence }
          : null,
      recommendedSubject:
        subjectChoice?.type === 'choice'
          ? {
              choice: subjectChoice.choice,
              confidence: subjectChoice.confidence,
              probabilities: subjectChoice.probabilities,
            }
          : null,
      clarityScore:
        clarityScore?.type === 'score'
          ? {
              score: clarityScore.score,
              maxScore: rubricCriteria.length - 1,
              normalized: clarityScore.score / (rubricCriteria.length - 1),
              confidence: clarityScore.confidence,
              legend: clarityScore.legend,
              probabilities: clarityScore.probabilities,
            }
          : null,
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Niyyah server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
