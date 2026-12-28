import { GeminiEmbeddingProvider } from './gemini.provider.js';
import { OpenAIEmbeddingProvider } from './openai.provider.js';

class EmbeddingProviderFactory {
  constructor() {
    this.cachedProvider = null;
  }

  getProvider() {
    if (this.cachedProvider) return this.cachedProvider;

    const providerType = (process.env.EMBEDDING_PROVIDER || 'gemini').toLowerCase();

    if (providerType === 'openai') {
      this.cachedProvider = new OpenAIEmbeddingProvider();
    } else {
      this.cachedProvider = new GeminiEmbeddingProvider();
    }

    return this.cachedProvider;
  }
}

export { EmbeddingProviderFactory };
export const embeddingProviderFactory = new EmbeddingProviderFactory();
