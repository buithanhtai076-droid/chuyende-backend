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
import type { Book } from './app/data/books';
import { BOOKS } from './app/data/books';

type ProductRecord = Book;

const browserDistFolder = join(import.meta.dirname, '../browser');
const mongoUri = process.env['MONGODB_URI'] ?? 'mongodb://localhost:27017';
const mongoDbName = process.env['MONGODB_DB'] ?? 'cdphp';
const mongoCollectionName = process.env['MONGODB_COLLECTION'] ?? 'products';

const app = express();
const angularApp = new AngularNodeAppEngine();

app.use(express.json());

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
    price: Number.isFinite(price) ? price : 0,
    oldPrice: Number.isFinite(oldPrice as number) ? (oldPrice as number) : undefined,
    rating: Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : 0,
    reviews: Number.isFinite(reviews) ? Math.max(0, reviews) : 0,
    badge: normalizeBadge(data['badge']),
    favorite: Boolean(data['favorite']),
  };
}

function validateProduct(product: Omit<ProductRecord, 'id'>): string | null {
  if (!product.title) return 'Vui long nhap ten sach';
  if (!product.author) return 'Vui long nhap tac gia';
  if (!product.category) return 'Vui long nhap danh muc';
  if (!product.price || product.price <= 0) return 'Gia phai lon hon 0';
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
    console.error('Khong the doc du lieu tu MongoDB', error);
    return res.status(500).json({ message: 'Khong the doc du lieu tu MongoDB' });
  }
});

app.get('/api/products/:id', async (req, res) => {
  const id = Number(req.params['id']);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ message: 'ID khong hop le' });
  }

  try {
    const collection = await getProductsCollection();
    const found = await collection.findOne({ id }, { projection: { _id: 0 } });
    if (!found) {
      return res.status(404).json({ message: 'Khong tim thay san pham' });
    }
    return res.json(found);
  } catch (error) {
    console.error('Khong the doc san pham tu MongoDB', error);
    return res.status(500).json({ message: 'Khong the doc du lieu tu MongoDB' });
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
    console.error('Khong the them san pham', error);
    return res.status(500).json({ message: 'Khong the them san pham' });
  }
});

app.put('/api/products/:id', async (req, res) => {
  const id = Number(req.params['id']);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ message: 'ID khong hop le' });
  }

  try {
    const collection = await getProductsCollection();
    const existing = await collection.findOne({ id });
    if (!existing) {
      return res.status(404).json({ message: 'Khong tim thay san pham' });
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
    console.error('Khong the cap nhat san pham', error);
    return res.status(500).json({ message: 'Khong the cap nhat san pham' });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  const id = Number(req.params['id']);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ message: 'ID khong hop le' });
  }

  try {
    const collection = await getProductsCollection();
    const deleted = await collection.deleteOne({ id });
    if (!deleted.deletedCount) {
      return res.status(404).json({ message: 'Khong tim thay san pham' });
    }

    return res.status(204).end();
  } catch (error) {
    console.error('Khong the xoa san pham', error);
    return res.status(500).json({ message: 'Khong the xoa san pham' });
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
