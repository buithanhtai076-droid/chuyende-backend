import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import type { Collection } from 'mongodb';
import { MongoClient } from 'mongodb';
import { join } from 'node:path';
import { readdir } from 'node:fs/promises';
import type { Book } from './app/data/books';
import { BOOKS } from './app/data/books';

type ProductRecord = Book;

const browserDistFolder = join(import.meta.dirname, '../browser');
const mongoUri = process.env['MONGODB_URI'] ?? 'mongodb://localhost:27017';
const mongoDbName = process.env['MONGODB_DB'] ?? 'cdphp';
const mongoCollectionName = process.env['MONGODB_COLLECTION'] ?? 'products';
const publicDir = join(import.meta.dirname, '../public');
const publicImagesDir = join(import.meta.dirname, '../public/images');

const app = express();
const angularApp = new AngularNodeAppEngine();

app.use(express.json());

// Serve static assets from /public (favicon, etc.)
app.use(
  express.static(publicDir, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

// Serve images from /public/images so /images/.. URLs work in SSR
app.use(
  '/images',
  express.static(publicImagesDir, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

app.use((req, res, next): void => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }
  next();
});

app.get('/api/images', async (_req, res) => {
  try {
    const files = await readdir(publicImagesDir);
    const images = files.filter((f) => /\.(png|jpe?g|webp|gif|svg)$/i.test(f));
    return res.json(images.map((f) => `/images/${f}`));
  } catch (error) {
    console.error('Khong doc duoc thu muc images', error);
    return res.status(500).json([]);
  }
});

function normalizeBadge(badge: unknown): ProductRecord['badge'] | undefined {
  const allowed: ProductRecord['badge'][] = ['Hot', 'New', 'Sale'];
  if (typeof badge !== 'string') return undefined;
  const candidate = badge.trim();
  return allowed.includes(candidate as ProductRecord['badge'])
    ? (candidate as ProductRecord['badge'])
    : undefined;
}

function normalizePayload(body: unknown): Omit<ProductRecord, 'id'> {
  const data = (body ?? {}) as Record<string, unknown>;

  const price = Number(data['price'] ?? 0);
  const oldPriceValue = data['oldPrice'];
  const oldPrice =
    oldPriceValue !== undefined && oldPriceValue !== null ? Number(oldPriceValue) : undefined;
  const rating = Number(data['rating'] ?? 0);
  const reviews = Number(data['reviews'] ?? 0);

  return {
    title: String(data['title'] ?? '').trim(),
    author: String(data['author'] ?? '').trim(),
    category: String(data['category'] ?? '').trim(),
    image: String(data['image'] ?? '').trim(),
    description: String(data['description'] ?? '').trim(),
    price: Number.isFinite(price) ? price : 0,
    oldPrice: Number.isFinite(oldPrice as number) ? (oldPrice as number) : undefined,
    rating: Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : 0,
    reviews: Number.isFinite(reviews) ? Math.max(0, reviews) : 0,
    badge: normalizeBadge(data['badge']),
    favorite: Boolean(data['favorite']),
  };
}

function validateProduct(product: Omit<ProductRecord, 'id'>): string | null {
  if (!product.title) return 'Vui lòng nhập tên sách';
  if (!product.author) return 'Vui lòng nhập tác giả';
  if (!product.category) return 'Vui lòng nhập danh mục';
  if (!product.price || product.price <= 0) return 'Giá phải lớn hơn 0';
  return null;
}

async function seedIfEmpty(collection: Collection<ProductRecord>): Promise<void> {
  const existingCount = await collection.countDocuments();
  if (existingCount === 0) {
    await collection.insertMany(BOOKS);
  }
}

let productsCollectionPromise: Promise<Collection<ProductRecord>> | null = null;
function getProductsCollection(): Promise<Collection<ProductRecord>> {
  if (!productsCollectionPromise) {
    const client = new MongoClient(mongoUri);
    productsCollectionPromise = client.connect().then(async (connectedClient) => {
      const db = connectedClient.db(mongoDbName);
      const collection = db.collection<ProductRecord>(mongoCollectionName);
      await collection.createIndex({ id: 1 }, { unique: true });
      await seedIfEmpty(collection);
      return collection;
    });

    productsCollectionPromise.catch((error) => {
      productsCollectionPromise = null;
      throw error;
    });
  }
  return productsCollectionPromise;
}

async function nextProductId(collection: Collection<ProductRecord>): Promise<number> {
  const latest = await collection
    .find({}, { projection: { id: 1 } })
    .sort({ id: -1 })
    .limit(1)
    .next();
  return latest?.id ? latest.id + 1 : 1;
}

app.get('/api/products', async (_req, res) => {
  try {
    const collection = await getProductsCollection();
    const list = await collection.find({}, { projection: { _id: 0 } }).toArray();
    return res.json(list);
  } catch (error) {
    console.error('Không thể đọc dữ liệu từ MongoDB', error);
    return res.status(500).json({ message: 'Không thể đọc dữ liệu từ MongoDB' });
  }
});

app.get('/api/products/:id', async (req, res) => {
  const id = Number(req.params['id']);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ message: 'ID không hợp lệ' });
  }

  try {
    const collection = await getProductsCollection();
    const found = await collection.findOne({ id }, { projection: { _id: 0 } });
    if (!found) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }
    return res.json(found);
  } catch (error) {
    console.error('Không thể đọc sản phẩm từ MongoDB', error);
    return res.status(500).json({ message: 'Không thể đọc dữ liệu từ MongoDB' });
  }
});

app.post('/api/products', async (req, res) => {
  const payload = normalizePayload(req.body);
  const validationError = validateProduct(payload);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  try {
    const collection = await getProductsCollection();
    const created: ProductRecord = { ...payload, id: await nextProductId(collection) };
    await collection.insertOne(created);
    return res.status(201).json(created);
  } catch (error) {
    console.error('Không thể thêm sản phẩm', error);
    return res.status(500).json({ message: 'Không thể thêm sản phẩm' });
  }
});

app.put('/api/products/:id', async (req, res) => {
  const id = Number(req.params['id']);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ message: 'ID không hợp lệ' });
  }

  try {
    const collection = await getProductsCollection();
    const existing = await collection.findOne({ id });
    if (!existing) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    const payload = normalizePayload({ ...existing, ...req.body });
    const validationError = validateProduct(payload);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const updated: ProductRecord = { ...payload, id };
    await collection.updateOne({ id }, { $set: updated });
    const saved = await collection.findOne({ id }, { projection: { _id: 0 } });

    return res.json(saved ?? updated);
  } catch (error) {
    console.error('Không thể cập nhật sản phẩm', error);
    return res.status(500).json({ message: 'Không thể cập nhật sản phẩm' });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  const id = Number(req.params['id']);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ message: 'ID không hợp lệ' });
  }

  try {
    const collection = await getProductsCollection();
    const deleted = await collection.deleteOne({ id });
    if (!deleted.deletedCount) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    return res.status(204).end();
  } catch (error) {
    console.error('Không thể xoá sản phẩm', error);
    return res.status(500).json({ message: 'Không thể xoá sản phẩm' });
  }
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
