import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import type { Book } from '../data/books';
import { ProductService } from '../data/product.service';
import { CartService } from '../data/cart.service';
import { NavbarComponent } from '../shared/navbar/navbar.component';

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
  imports: [FormsModule, CommonModule, RouterLink, NavbarComponent],
})
export class HomeComponent implements OnInit, OnDestroy {
  constructor(private productService: ProductService, private cartService: CartService) {}

  search = '';
  selectedCategory = 'Tat ca';
  isLoggedIn = false;
  isAdmin = false;

  cartCount = 0;
  cartItems: Book[] = [];

  categories: string[] = ['Tat ca'];

  slides: Slide[] = [
    {
      title: 'Uu dai dac biet',
      subtitle: 'Giam gia den 40% cho cac dau sach yeu thich',
      btnPrimary: 'Kham pha ngay',
      btnSecondary: 'Xem uu dai',
      image: 'assets/banner/banner1.jpg',
    },
    {
      title: 'Sach moi moi tuan',
      subtitle: 'Cap nhat hang tram dau sach moi nhat',
      btnPrimary: 'Xem sach moi',
      btnSecondary: 'Danh muc',
      image: 'assets/banner/banner2.jpg',
    },
    {
      title: 'Giao hang nhanh',
      subtitle: 'Nhan sach trong 24h tai TP.HCM & Ha Noi',
      btnPrimary: 'Mua ngay',
      btnSecondary: 'Chi tiet',
      image: 'assets/banner/banner3.jpg',
    },
  ];

  currentSlide = 0;
  private slideInterval?: ReturnType<typeof setInterval>;
  private sub?: Subscription;
  private cartSub?: Subscription;

  books: Book[] = [];

  get filteredBooks(): Book[] {
    const keyword = this.search.trim().toLowerCase();

    return this.books
      .filter((b) => this.selectedCategory === 'Tat ca' || b.category === this.selectedCategory)
      .filter(
        (b) =>
          !keyword ||
          b.title.toLowerCase().includes(keyword) ||
          b.author.toLowerCase().includes(keyword),
      )
      .sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite));
  }

  ngOnInit(): void {
    this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    this.isAdmin = localStorage.getItem('role') === 'admin';
    this.sub = this.productService.products$.subscribe((list) => {
      this.books = list;
      const cats = Array.from(new Set(list.map((b) => b.category)));
      this.categories = ['Tat ca', ...cats];
      if (!this.categories.includes(this.selectedCategory)) {
        this.selectedCategory = 'Tat ca';
      }
    });
    this.cartSub = this.cartService.items$.subscribe(
      (items) => (this.cartCount = items.reduce((sum, it) => sum + it.qty, 0)),
    );
    this.startAutoSlide();
  }

  ngOnDestroy(): void {
    this.stopAutoSlide();
    this.sub?.unsubscribe();
    this.cartSub?.unsubscribe();
  }

  startAutoSlide(): void {
    this.slideInterval = setInterval(() => this.nextSlide(), 4000);
  }

  stopAutoSlide(): void {
    if (this.slideInterval) clearInterval(this.slideInterval);
  }

  nextSlide(): void {
    this.currentSlide = (this.currentSlide + 1) % this.slides.length;
  }

  prevSlide(): void {
    this.currentSlide = (this.currentSlide - 1 + this.slides.length) % this.slides.length;
  }

  goToSlide(index: number): void {
    this.currentSlide = index;
  }

  toggleFavorite(book: Book, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    book.favorite = !book.favorite;
  }

  addToCart(book: Book): void {
    this.cartService.add(book);
  }

  formatVND(value: number): string {
    return value.toLocaleString('vi-VN') + ' VND';
  }

  getStars(rating: number): string {
    return '*'.repeat(Math.floor(rating));
  }

  calculateDiscount(price: number, oldPrice?: number): number {
    if (!oldPrice) return 0;
    return Math.round(((oldPrice - price) / oldPrice) * 100);
  }

  handleLogout(): void {
    this.isLoggedIn = false;
    this.isAdmin = false;
  }
}
