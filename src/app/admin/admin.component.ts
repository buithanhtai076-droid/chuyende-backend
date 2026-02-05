import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ProductService } from '../data/product.service';
import type { Book } from '../data/books';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize, timeout } from 'rxjs/operators';
import { FooterComponent } from '../shared/footer/footer.component';

type NewProduct = Omit<Book, 'id' | 'favorite'>;

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, FooterComponent],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css'],
})
export class AdminComponent implements OnInit {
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
    description: '',
  };

  selectedFileName = '';
  previewUrl: string | null = null;

  editingId: number | null = null;
  isSaving = false;
  deletingId: number | null = null;
  serverError = '';
  showFormError = signal(false);

  ngOnInit(): void {}

  addOrUpdateProduct(): void {
    if (!this.form.title || !this.form.author || !this.form.category || this.form.price <= 0) {
      this.showFormError.set(true);
      return;
    }
    this.isSaving = true;
    this.serverError = '';
    const payload = {
      ...this.form,
      image: this.normalizeImagePath(this.form.image) ?? '',
    };
    const request$ = this.editingId
      ? this.productService.update(this.editingId, payload)
      : this.productService.add(payload);

    request$
      .pipe(
        timeout(10000),
        finalize(() => (this.isSaving = false)),
      )
      .subscribe({
        next: () => {
          this.isSaving = false;
          this.showFormError.set(false);
          this.resetForm();
          this.editingId = null;
        },
        error: () => {
          this.isSaving = false;
          this.serverError = 'Không thể lưu vào cơ sở dữ liệu, vui lòng thử lại.';
        },
      });
  }

  deleteProduct(id: number): void {
    this.deletingId = id;
    this.serverError = '';
    this.productService
      .remove(id)
      .pipe(
        timeout(10000),
        finalize(() => (this.deletingId = null)),
      )
      .subscribe({
        error: () => {
          this.serverError = 'Không thể xoá sản phẩm, vui lòng thử lại.';
        },
      });
  }

  startEdit(p: Book): void {
    this.form = {
      title: p.title,
      author: p.author,
      price: p.price,
      oldPrice: p.oldPrice,
      rating: p.rating,
      reviews: p.reviews,
      category: p.category,
      image: p.image,
      badge: p.badge,
      description: p.description,
    };
    this.editingId = p.id;
    this.selectedFileName = '';
    this.previewUrl = null;
  }

  cancelEdit(): void {
    this.editingId = null;
    this.resetForm();
    this.showFormError.set(false);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      this.selectedFileName = '';
      this.previewUrl = null;
      this.form.image = '';
      return;
    }
    this.selectedFileName = file.name;
    this.previewUrl = URL.createObjectURL(file);
    this.form.image = `/images/${file.name}`;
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
      description: '',
    };
    this.selectedFileName = '';
    this.previewUrl = null;
  }

  private normalizeImagePath(path?: string): string {
    if (!path || !path.trim()) return '/images/placeholder.png';
    // Giữ nguyên URL tuyệt đối hoặc data URL
    if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:')) return path;
    // Bỏ ./ hoặc / dư, rồi thêm slash đầu để trỏ đúng public/images
    const cleaned = path.replace(/^\.?\/+/, '');
    return `/${cleaned}`;
  }
}
