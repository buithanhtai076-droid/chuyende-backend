import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, catchError, map, of, tap } from 'rxjs';
import { BOOKS, type Book } from './books';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly apiUrl = '/api/products';
  private readonly storageKey = 'products';
  private readonly storageAvailable = typeof localStorage !== 'undefined';
  private readonly productsSubject = new BehaviorSubject<Book[]>(this.loadFromStorage());
  readonly products$ = this.productsSubject.asObservable();

  constructor(private http: HttpClient) {
    this.refresh();
  }

  refresh(): void {
    const local = this.loadFromStorage();
    if (local.length) {
      this.productsSubject.next(local);
    }

    this.http
      .get<Book[]>(this.apiUrl)
      .pipe(
        map((list) => list.map((p) => this.normalizeProduct(p))),
        tap((list) => {
          // Nếu API trả về rỗng thì giữ nguyên dữ liệu hiện có
          if (list.length === 0) return;
          const merged = this.mergeProducts(this.productsSubject.value, list);
          this.productsSubject.next(merged);
          this.saveToStorage(merged);
        }),
        catchError((error) => {
          console.error('Khong the doc du lieu tu API, dung du lieu cuc bo/seed', error);
          const current = this.productsSubject.value;
          const normalized =
            current.length > 0 ? current : BOOKS.map((p) => this.normalizeProduct(p));
          this.productsSubject.next(normalized);
          this.saveToStorage(normalized);
          return of(normalized);
        }),
      )
      .subscribe();
  }

  getAll(): Book[] {
    return this.productsSubject.value;
  }

  getById$(id: number) {
    return this.products$.pipe(map((list) => list.find((b) => b.id === id)));
  }

  add(product: Omit<Book, 'id'>) {
    return this.http.post<Book>(this.apiUrl, product).pipe(
      tap((created) => {
        const updated = [...this.productsSubject.value, created];
        this.productsSubject.next(updated);
        this.saveToStorage(updated);
      }),
      catchError((error) => {
        console.warn('Them san pham offline, luu localStorage', error);
        const nextId =
          Math.max(
            ...this.productsSubject.value.map((p) => p.id),
            ...BOOKS.map((p) => p.id),
            0,
          ) + 1;
        const created = this.normalizeProduct({ id: nextId, ...product });
        const updated = [...this.productsSubject.value, created];
        this.productsSubject.next(updated);
        this.saveToStorage(updated);
        return of(created);
      }),
    );
  }

  update(id: number, changes: Partial<Omit<Book, 'id'>>) {
    return this.http.put<Book>(`${this.apiUrl}/${id}`, changes).pipe(
      tap((updated) => {
        const next = this.productsSubject.value.map((p) => (p.id === id ? updated : p));
        this.productsSubject.next(next);
        this.saveToStorage(next);
      }),
      catchError((error) => {
        console.warn('Cap nhat san pham offline, luu localStorage', error);
        const next = this.productsSubject.value.map((p) =>
          p.id === id ? { ...p, ...changes } : p,
        );
        this.productsSubject.next(next);
        this.saveToStorage(next);
        return of(next.find((p) => p.id === id)!);
      }),
    );
  }

  remove(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        const next = this.productsSubject.value.filter((b) => b.id !== id);
        this.productsSubject.next(next);
        this.saveToStorage(next);
      }),
      catchError((error) => {
        console.warn('Xoa san pham offline, luu localStorage', error);
        const next = this.productsSubject.value.filter((b) => b.id !== id);
        this.productsSubject.next(next);
        this.saveToStorage(next);
        return of(void 0);
      }),
    );
  }

  private mergeProducts(current: Book[], incoming: Book[]): Book[] {
    const merged = new Map<number, Book>();
    incoming.forEach((p) => merged.set(p.id, p)); // dữ liệu API
    current.forEach((p) => merged.set(p.id, p)); // local ghi đè nếu cùng id
    return Array.from(merged.values());
  }

  private normalizeProduct(product: Book): Book {
    const seed = BOOKS.find((b) => b.id === product.id);
    return {
      ...product,
      title: seed?.title ?? product.title,
      author: seed?.author ?? product.author,
      category: this.normalizeCategory(product.category),
    };
  }

  private normalizeCategory(raw: string): string {
    switch (raw) {
      case 'Ky nang':
        return 'Kỹ năng';
      case 'Van hoc':
        return 'Văn học';
      case 'Cong nghe':
        return 'Công nghệ';
      case 'Thieu nhi':
        return 'Thiếu nhi';
      case 'Tat ca':
        return 'Tất cả';
      default:
        return raw;
    }
  }

  private loadFromStorage(): Book[] {
    if (!this.storageAvailable) return [];
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Book[];
      if (!Array.isArray(parsed)) return [];
      return parsed.map((p) => this.normalizeProduct(p));
    } catch {
      return [];
    }
  }

  private saveToStorage(list: Book[]): void {
    if (!this.storageAvailable) return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(list));
    } catch {
      // ignore
    }
  }
}
