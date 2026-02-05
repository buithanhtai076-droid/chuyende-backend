import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import type { Book } from '../data/books';
import { ProductService } from '../data/product.service';
import { CartService } from '../data/cart.service';
import { NavbarComponent } from '../shared/navbar/navbar.component';
import { FooterComponent } from '../shared/footer/footer.component';

type Slide = {
  title: string;
  subtitle: string;
  btnPrimary: string;
  btnSecondary: string;
  image: string;
};

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  imports: [FormsModule, CommonModule, NavbarComponent, FooterComponent],
})
export class HomeComponent implements OnInit, OnDestroy {
  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private router: Router,
  ) {}

  search = '';
  selectedCategory = 'Tất cả';
  isLoggedIn = false;
  isAdmin = false;

  cartCount = 0;
  cartItems: Book[] = [];

  categories: string[] = ['Tất cả'];

  slides: Slide[] = [
    {
      title: 'Ưu đãi đặc biệt',
      subtitle: 'Giảm giá đến 40% cho các đầu sách yêu thích',
      btnPrimary: 'Khám phá ngay',
      btnSecondary: 'Xem ưu đãi',
      image: 'images/carousel1.jpg',
    },
    {
      title: 'Sách mới mỗi tuần',
      subtitle: 'Cập nhật hàng trăm đầu sách mới nhất',
      btnPrimary: 'Xem sách mới',
      btnSecondary: 'Danh mục',
      image: 'images/carousel2.jpg',
    },
    {
      title: 'Giao hàng nhanh',
      subtitle: 'Nhận sách trong 24h tại TP.HCM & Hà Nội',
      btnPrimary: 'Mua ngay',
      btnSecondary: 'Chi tiết',
      image: 'images/carousel3.jpg',
    },
  ];

  currentSlide = 0;

  products: Book[] = [];

  private sub?: Subscription;
  private cartSub?: Subscription;

  ngOnInit(): void {
    this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    this.isAdmin = localStorage.getItem('role') === 'admin';

    this.sub = this.productService.products$.subscribe((books) => {
      this.products = books;
      const cats = Array.from(new Set(books.map((b) => b.category)));
      this.categories = ['Tất cả', ...cats];
      if (!this.categories.includes(this.selectedCategory)) {
        this.selectedCategory = 'Tất cả';
      }
    });

    this.cartSub = this.cartService.items$.subscribe((items) => {
      this.cartItems = items;
      this.cartCount = items.reduce((sum, it) => sum + it.qty, 0);
    });

    this.autoSlide();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.cartSub?.unsubscribe();
  }

  get filteredBooks(): Book[] {
    const keyword = this.search.trim().toLowerCase();
    return this.products
      .filter((b) => this.selectedCategory === 'Tất cả' || b.category === this.selectedCategory)
      .filter((b) => !keyword || b.title.toLowerCase().includes(keyword) || b.author.toLowerCase().includes(keyword));
  }

  goToSlide(index: number) {
    this.currentSlide = index;
  }

  nextSlide() {
    this.currentSlide = (this.currentSlide + 1) % this.slides.length;
  }

  prevSlide() {
    this.currentSlide = (this.currentSlide - 1 + this.slides.length) % this.slides.length;
  }

  autoSlide() {
    setInterval(() => this.nextSlide(), 5000);
  }

  addToCart(book: Book) {
    this.cartService.add(book);
  }

  goToDetail(id: number): void {
    this.router.navigate(['/products', id]);
  }

  handleLogout(): void {
    this.isLoggedIn = false;
    this.isAdmin = false;
  }

  formatVND(value: number): string {
    return value.toLocaleString('vi-VN') + ' ₫';
  }

  calculateDiscount(price: number, oldPrice?: number): number {
    if (!oldPrice || oldPrice === 0) return 0;
    return Math.round(((oldPrice - price) / oldPrice) * 100);
  }

  toggleFavorite(book: Book, event?: Event): void {
    event?.stopPropagation();
    this.products = this.products.map((p) =>
      p.id === book.id ? { ...p, favorite: !p.favorite } : p,
    );
  }

  getStars(rating: number): string {
    const fullStars = Math.floor(rating);
    const hasHalf = rating - fullStars >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);
    return '★'.repeat(fullStars) + (hasHalf ? '½' : '') + '☆'.repeat(Math.max(0, emptyStars));
  }
}
