import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, catchError, map, of, tap, throwError } from 'rxjs';
import { BOOKS, type Book } from './books';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly apiUrl = '/api/products';
  private readonly productsSubject = new BehaviorSubject<Book[]>([]);
  readonly products$ = this.productsSubject.asObservable();

  constructor(private http: HttpClient) {
    this.refresh();
  }

  refresh(): void {
    this.http
      .get<Book[]>(this.apiUrl)
      .pipe(
        tap((list) => this.productsSubject.next(list)),
        catchError((error) => {
          console.error('Khong the doc du lieu tu API, dung du lieu seed', error);
          this.productsSubject.next(BOOKS);
          return of(BOOKS);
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
      tap((created) => this.productsSubject.next([...this.productsSubject.value, created])),
      catchError((error) => {
        console.error('Them san pham that bai', error);
        return throwError(() => error);
      }),
    );
  }

  update(id: number, changes: Partial<Omit<Book, 'id'>>) {
    return this.http.put<Book>(`${this.apiUrl}/${id}`, changes).pipe(
      tap((updated) =>
        this.productsSubject.next(
          this.productsSubject.value.map((p) => (p.id === id ? updated : p)),
        ),
      ),
      catchError((error) => {
        console.error('Cap nhat san pham that bai', error);
        return throwError(() => error);
      }),
    );
  }

  remove(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() =>
        this.productsSubject.next(this.productsSubject.value.filter((b) => b.id !== id)),
      ),
      catchError((error) => {
        console.error('Xoa san pham that bai', error);
        return throwError(() => error);
      }),
    );
  }
}
