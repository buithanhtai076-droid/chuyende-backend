import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ProductService } from '../data/product.service';
import type { Book } from '../data/books';
import { toSignal } from '@angular/core/rxjs-interop';

type NewProduct = Omit<Book, 'id' | 'favorite'>;

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css'],
})
export class AdminComponent {
  private productService = inject(ProductService);
  products = toSignal(this.productService.products$, { initialValue: [] });

  form: NewProduct = {
    title: '',
    author: '',
    price: 0,
    oldPrice: undefined,
    rating: 0,
    reviews: 0,
    category: '',
    image: '',
    badge: undefined,
  };

  editingId: number | null = null;
  isSaving = false;
  deletingId: number | null = null;
  serverError = '';
  showFormError = signal(false);

  addOrUpdateProduct(): void {
    if (!this.form.title || !this.form.author || !this.form.category || this.form.price <= 0) {
      this.showFormError.set(true);
      return;
    }
    this.isSaving = true;
    this.serverError = '';
    const payload = { ...this.form };
    const request$ = this.editingId
      ? this.productService.update(this.editingId, payload)
      : this.productService.add(payload);

    request$.subscribe({
      next: () => {
        this.isSaving = false;
        this.showFormError.set(false);
        this.resetForm();
        this.editingId = null;
      },
      error: () => {
        this.isSaving = false;
        this.serverError = 'Khong the luu vao co so du lieu, vui long thu lai.';
      },
    });
  }

  deleteProduct(id: number): void {
    this.deletingId = id;
    this.serverError = '';
    this.productService.remove(id).subscribe({
      next: () => {
        if (this.editingId === id) {
          this.resetForm();
          this.editingId = null;
        }
        this.deletingId = null;
      },
      error: () => {
        this.deletingId = null;
        this.serverError = 'Khong the xoa san pham, vui long thu lai.';
      },
    });
  }

  startEdit(product: Book): void {
    const { id, favorite, ...rest } = product;
    this.form = { ...rest };
    this.editingId = id;
    this.showFormError.set(false);
    this.serverError = '';
  }

  cancelEdit(): void {
    this.resetForm();
    this.editingId = null;
    this.serverError = '';
    this.showFormError.set(false);
  }

  private resetForm(): void {
    this.form = {
      title: '',
      author: '',
      price: 0,
      oldPrice: undefined,
      rating: 0,
      reviews: 0,
      category: '',
      image: '',
      badge: undefined,
    };
  }
}
