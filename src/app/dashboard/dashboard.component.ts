import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import type { Book } from '../data/books';
import { ProductService } from '../data/product.service';
import { NavbarComponent } from '../shared/navbar/navbar.component';
import { FooterComponent } from '../shared/footer/footer.component';
import { AuthService, type StoredUser } from '../auth/auth.service';

type StatCard = {
  label: string;
  value: string;
  desc?: string;
  accent?: 'indigo' | 'orange' | 'teal' | 'slate';
};

type TrendPoint = { label: string; value: number };

type Insight = { title: string; detail: string; tone?: 'good' | 'warn' };

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent, FooterComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent implements OnInit, OnDestroy {
  search = '';
  cartCount = 0;
  isLoggedIn = false;
  isAdmin = false;

  statCards: StatCard[] = [];
  trendData: TrendPoint[] = [];
  categoryStats: { label: string; count: number }[] = [];
  topProducts: Book[] = [];
  insights: Insight[] = [];

  lastUpdated = new Date();
  users: StoredUser[] = [];

  private products: Book[] = [];
  private readonly trendBase: TrendPoint[] = [
    { label: 'T1', value: 320 },
    { label: 'T2', value: 410 },
    { label: 'T3', value: 365 },
    { label: 'T4', value: 440 },
    { label: 'T5', value: 395 },
    { label: 'T6', value: 0 }, // filled from product data
  ];
  private sub?: Subscription;

  constructor(private productService: ProductService, private authService: AuthService) {}

  ngOnInit(): void {
    this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    this.isAdmin = localStorage.getItem('role') === 'admin';
    this.sub = this.productService.products$.subscribe((list) => {
      this.products = list;
      this.refreshDerived();
    });
    this.users = this.authService.getUsers();
    this.refreshDerived();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  get trendMax(): number {
    return Math.max(...this.trendData.map((t) => t.value), 1);
  }

  get maxCategoryCount(): number {
    return Math.max(...this.categoryStats.map((c) => c.count), 1);
  }

  getCategoryWidth(count: number): string {
    return `${Math.round((count / this.maxCategoryCount) * 100)}%`;
  }

  getTrendHeight(value: number): string {
    return `${Math.round((value / this.trendMax) * 100)}%`;
  }

  formatNumber(value: number): string {
    return value.toLocaleString('vi-VN');
  }

  formatCurrency(value: number): string {
    return `${value.toLocaleString('vi-VN')} ₫`;
  }

  handleLogout(): void {
    this.isLoggedIn = false;
    this.isAdmin = false;
  }

  removeUser(email: string): void {
    this.authService.removeUser(email);
    this.users = this.authService.getUsers();
  }

  private refreshDerived(): void {
    const total = this.products.length;
    const categoryCounts = new Map<string, number>();
    let discounted = 0;
    let ratingSum = 0;
    let bestSeller: Book | undefined;
    let hotCount = 0;
    let totalPrice = 0;

    this.products.forEach((p) => {
      categoryCounts.set(p.category, (categoryCounts.get(p.category) ?? 0) + 1);
      if (p.oldPrice) discounted += 1;
      ratingSum += p.rating;
      totalPrice += p.price;
      if (!bestSeller || p.reviews > bestSeller.reviews) {
        bestSeller = p;
      }
      if (p.badge === 'Hot') hotCount += 1;
    });

    this.categoryStats = Array.from(categoryCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

    const avgRating = total ? ratingSum / total : 0;
    const avgPrice = total ? totalPrice / total : 0;

    this.statCards = [
      { label: 'Tổng sản phẩm', value: this.formatNumber(total), desc: 'Danh mục đang bán', accent: 'indigo' },
      { label: 'Sản phẩm giảm giá', value: this.formatNumber(discounted), desc: 'Trên toàn bộ đầu sách', accent: 'orange' },
      { label: 'Giá trung bình', value: this.formatCurrency(Math.round(avgPrice)), desc: 'Ước tính', accent: 'teal' },
      { label: 'Lượt đánh giá cao nhất', value: bestSeller ? bestSeller.title : 'Chưa có dữ liệu', desc: 'Top reviews', accent: 'slate' },
    ];

    this.trendData = this.trendBase.map((p, idx) =>
      idx === this.trendBase.length - 1 ? { ...p, value: total * 12 } : p,
    );

    this.topProducts = [...this.products].sort((a, b) => b.reviews - a.reviews).slice(0, 4);

    this.insights = [
      {
        title: 'Hot products',
        detail: `${hotCount} đang gán nhãn Hot`,
        tone: 'good',
      },
      {
        title: 'Giảm giá',
        detail: 'Trên toàn bộ đầu sách',
      },
      {
        title: 'Giá trung bình',
        detail: avgPrice ? `${this.formatCurrency(Math.round(avgPrice))}/sách` : 'Đang cập nhật',
      },
      {
        title: 'Sản phẩm giảm giá',
        detail: `${discounted} đầu sách đang dưới giá gốc`,
      },
      {
        title: 'Lượt đánh giá cao nhất',
        detail: bestSeller ? `${bestSeller.title} (${this.formatNumber(bestSeller.reviews)} đánh giá)` : 'Chưa có dữ liệu',
      },
    ];

    this.lastUpdated = new Date();
  }
}
