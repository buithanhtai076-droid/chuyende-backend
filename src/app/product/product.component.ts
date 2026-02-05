import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { NavbarComponent } from '../shared/navbar/navbar.component';
import { FooterComponent } from '../shared/footer/footer.component';
import { ProductService } from '../data/product.service';
import type { Book } from '../data/books';
import { Subscription } from 'rxjs';
import { CartService } from '../data/cart.service';

@Component({
  selector: 'app-product',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, NavbarComponent, FooterComponent],
  templateUrl: './product.component.html',
  styleUrls: ['./product.component.css'],
})
export class ProductComponent implements OnInit, OnDestroy {
  books: Book[] = [];
  search = '';
  categories: string[] = ['Tất cả'];
  selectedCategory = 'Tất cả';
  cartCount = 0;
  isLoggedIn = false;
  isAdmin = false;
  private sub?: Subscription;
  private cartSub?: Subscription;

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    this.isAdmin = localStorage.getItem('role') === 'admin';
    this.sub = this.productService.products$.subscribe((list) => {
      this.books = list;
      const cats = Array.from(new Set(list.map((b) => b.category)));
      this.categories = ['Tất cả', ...cats];
      if (!this.categories.includes(this.selectedCategory)) {
        this.selectedCategory = 'Tất cả';
      }
    });
    this.cartSub = this.cartService.items$.subscribe(
      (items) => (this.cartCount = items.reduce((sum, it) => sum + it.qty, 0)),
    );
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.cartSub?.unsubscribe();
  }

  get filteredBooks(): Book[] {
    const keyword = this.search.trim().toLowerCase();
    return this.books
      .filter((b) => this.selectedCategory === 'Tất cả' || b.category === this.selectedCategory)
      .filter((b) => !keyword || b.title.toLowerCase().includes(keyword) || b.author.toLowerCase().includes(keyword));
  }

  formatVND(value: number): string {
    return value.toLocaleString('vi-VN') + ' ₫';
  }

  calculateDiscount(price: number, oldPrice?: number): number {
    if (!oldPrice) return 0;
    return Math.round(((oldPrice - price) / oldPrice) * 100);
  }

  handleLogout(): void {
    this.isLoggedIn = false;
    this.isAdmin = false;
  }

  addToCart(book: Book): void {
    this.cartService.add(book);
  }

  goToDetail(id: number): void {
    this.router.navigate(['/products', id]);
  }
}
