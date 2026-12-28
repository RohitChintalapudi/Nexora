import { GoogleGenAI } from '@google/genai';
import { BaseEmbeddingProvider } from './embedding.interface.js';

/**
 * L2-normalize an embedding vector (recommended for MRL-truncated dimensions < 3072)
 * @param {number[]} values
 * @returns {number[]}
 */
function normalizeVector(values) {
  let normSq = 0;
  for (let i = 0; i < values.length; i++) {
    normSq += values[i] * values[i];
  }
  const norm = Math.sqrt(normSq);
  if (norm === 0) return values;
  return values.map((v) => v / norm);
}

export class GeminiEmbeddingProvider extends BaseEmbeddingProvider {
  constructor(modelName = 'gemini-embedding-2') {
    super();
    this.modelName = process.env.GEMINI_EMBEDDING_MODEL || modelName;
    this.dimension = parseInt(process.env.EMBEDDING_DIMENSIONS || '768', 10);
    this.client = null;
  }

  getClient() {
    if (!this.client) {
      const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
      if (!apiKey || !apiKey.trim()) {
        throw new Error('GEMINI_API_KEY is not configured in backend/.env.');
      }
      this.client = new GoogleGenAI({ apiKey: apiKey.trim() });
    }
    return this.client;
  }

  /**
   * Generate embeddings for an array of code chunks in a single batched API call
   * @param {string[]} texts
   * @returns {Promise<number[][]>}
   */
  async embedDocuments(texts) {
    if (!texts || texts.length === 0) return [];
    const ai = this.getClient();

    const cleanTexts = texts.map((t) => (t || '').trim().substring(0, 8000) || ' ');

    const response = await ai.models.embedContent({
      model: this.modelName,
      contents: cleanTexts.map((text) => ({ parts: [{ text }] })),
      config: {
        outputDimensionality: this.dimension,
        taskType: 'RETRIEVAL_DOCUMENT'
      }
    });

    const rawEmbeddings = response?.embeddings || [];
    if (rawEmbeddings.length !== cleanTexts.length) {
      throw new Error(
        `Gemini embedding count mismatch: expected ${cleanTexts.length}, received ${rawEmbeddings.length}`
      );
    }

    return rawEmbeddings.map((item) => {
      const values = item?.values || [];
      if (values.length !== this.dimension) {
        throw new Error(
          `Embedding dimension mismatch: expected ${this.dimension}, received ${values.length}`
        );
      }
      return normalizeVector(values);
    });
  }

  /**
   * Generate embedding for a single search query
   * @param {string} text
   * @returns {Promise<number[]>}
   */
  async embedQuery(text) {
    const cleanText = (text || '').trim().substring(0, 8000);
    if (!cleanText) return new Array(this.dimension).fill(0);

    const ai = this.getClient();
    const response = await ai.models.embedContent({
      model: this.modelName,
      contents: cleanText,
      config: {
        outputDimensionality: this.dimension,
        taskType: 'RETRIEVAL_QUERY'
      }
    });

    const values = response?.embeddings?.[0]?.values || [];
    if (values.length !== this.dimension) {
      throw new Error(
        `Embedding dimension mismatch: expected ${this.dimension}, received ${values.length}`
      );
    }

    return normalizeVector(values);
  }

  getDimension() {
    return this.dimension;
  }

  getModelName() {
    return this.modelName;
  }
}
