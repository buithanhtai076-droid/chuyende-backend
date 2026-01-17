import { Injectable } from '@angular/core';
import { BehaviorSubject, map } from 'rxjs';
import type { Book } from './books';

export type CartItem = Book & { qty: number };

const STORAGE_KEY = 'cartItems';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storageAvailable = typeof localStorage !== 'undefined';
  private readonly itemsSubject = new BehaviorSubject<CartItem[]>(this.loadFromStorage());
  readonly items$ = this.itemsSubject.asObservable();
  readonly count$ = this.items$.pipe(map((list) => list.reduce((sum, it) => sum + it.qty, 0)));

  add(book: Book, qty = 1): void {
    const items = this.itemsSubject.value;
    const existing = items.find((it) => it.id === book.id);
    const updated: CartItem[] = existing
      ? items.map((it) => (it.id === book.id ? { ...it, qty: it.qty + qty } : it))
      : [...items, { ...book, qty }];
    this.commit(updated);
  }

  setQty(id: number, qty: number): void {
    const items = this.itemsSubject.value;
    const updated =
      qty <= 0 ? items.filter((it) => it.id !== id) : items.map((it) => (it.id === id ? { ...it, qty } : it));
    this.commit(updated);
  }

  remove(id: number): void {
    const updated = this.itemsSubject.value.filter((it) => it.id !== id);
    this.commit(updated);
  }

  clear(): void {
    this.commit([]);
  }

  private commit(items: CartItem[]): void {
    this.itemsSubject.next(items);
    this.saveToStorage(items);
  }

  private loadFromStorage(): CartItem[] {
    if (!this.storageAvailable) return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((it) => ({ ...it, qty: Number(it.qty) || 0 }))
        .filter((it) => it.qty > 0);
    } catch {
      return [];
    }
  }

  private saveToStorage(items: CartItem[]): void {
    if (!this.storageAvailable) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // best-effort
    }
  }
}
