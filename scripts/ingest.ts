import Parser from 'rss-parser';
import axios from 'axios';
import { JSDOM } from 'jsdom';
import { v5 as uuidv5 } from 'uuid';


import { chunkText } from '../src/utils/chunk.js';
import { upsertDocuments, ensureCollection } from '../src/services/vectorStore.js';
import { log } from '../src/services/logger.js';


const feeds = [
  'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
  'https://www.aljazeera.com/xml/rss/all.xml',
  'https://feeds.bbci.co.uk/news/world/rss.xml',
  'https://www.theguardian.com/world/rss',
  'https://www.reuters.com/rss/worldNews',
];

(async () => {
  await ensureCollection();
  const parser = new Parser();
  const seen = new Set<string>();

  let docs: Array<{
    id: string;
    text: string;
    source: string;
    publishedAt: string | null;
    title?: string | null;
  }> = [];

  for (const url of feeds) {
    try {
      const feed = await parser.parseURL(url);
      for (const item of (feed.items ?? []).slice(0, 12)) {
        const link = item.link || '';
        if (!link || seen.has(link)) continue;
        seen.add(link);

        try {
          const html = await axios
            .get(link, {
              timeout: 12000,
              maxRedirects: 5,
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
                'Accept-Language': 'en-US,en;q=0.9',
                Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              },
              responseType: 'text',
              decompress: true,
              validateStatus: (s) => s >= 200 && s < 400,
            })
            .then((r) => (typeof r.data === 'string' ? r.data : String(r.data)));

          const dom = new JSDOM(html, { url: link });

          const raw = dom.window.document.body.textContent ?? '';
          const text = raw.replace(/\s+/g, ' ').trim();
          if (!text) continue;

          const chunks = chunkText(text, 1200);
          chunks.forEach((ch, idx) => {
            const id = uuidv5(`${link}#${idx}`, uuidv5.URL);
            docs.push({
              id,
              text: ch,
              source: link,
              publishedAt: (item.isoDate as string) ?? (item.pubDate as string) ?? null,
              title: (item.title as string) ?? null,
            });
          });
        } catch {
          log.warn('Fetch article failed', link);
        }
      }
    } catch {
      log.warn('RSS parse failed', url);
    }
  }

  if (docs.length > 500) docs = docs.slice(0, 500);

  log.info(`Upserting ${docs.length} chunks...`);
  await upsertDocuments(docs);
  log.info('Ingestion complete.');
})();
