import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import type { Book } from '../data/books';
import { ProductService } from '../data/product.service';
import { NavbarComponent } from '../shared/navbar/navbar.component';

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
  imports: [CommonModule, RouterLink, NavbarComponent],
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

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    this.isAdmin = localStorage.getItem('role') === 'admin';
    this.sub = this.productService.products$.subscribe((list) => {
      this.products = list;
      this.refreshDerived();
    });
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
    return `${value.toLocaleString('vi-VN')} VND`;
  }

  handleLogout(): void {
    this.isLoggedIn = false;
    this.isAdmin = false;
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

    this.topProducts = [...this.products]
      .sort((a, b) => b.rating - a.rating || b.reviews - a.reviews)
      .slice(0, 5);

    const avgRating = total ? ratingSum / total : 0;
    const avgPrice = total ? totalPrice / total : 0;
    const bestCategory = this.categoryStats.at(0)?.label ?? 'Dang cap nhat';

    this.trendData = this.trendBase.map((item, idx, arr) => {
      if (idx === arr.length - 1) {
        return { ...item, value: item.value + total * 25 };
      }
      return item;
    });

    this.statCards = [
      {
        label: 'Tong san pham',
        value: total.toString(),
        desc: `${hotCount} dang gan nhan Hot`,
        accent: 'indigo',
      },
      {
        label: 'Danh muc',
        value: categoryCounts.size.toString(),
        desc: `Nhom dan dau: ${bestCategory}`,
        accent: 'teal',
      },
      {
        label: 'Giam gia',
        value: discounted.toString(),
        desc: 'Co khuyen mai dang hoat dong',
        accent: 'orange',
      },
      {
        label: 'Diem TB',
        value: avgRating.toFixed(1),
        desc: 'Tren toan bo dau sach',
        accent: 'slate',
      },
    ];

    this.insights = [
      {
        title: 'Gia trung binh',
        detail: avgPrice ? `${this.formatCurrency(Math.round(avgPrice))}/sach` : 'Dang cap nhat',
        tone: 'good',
      },
      {
        title: 'San pham giam gia',
        detail: `${discounted} dau sach dang duoi gia goc`,
      },
      {
        title: 'Luot danh gia cao nhat',
        detail: bestSeller ? `${bestSeller.title} (${this.formatNumber(bestSeller.reviews)} reviews)` : 'Chua co du lieu',
        tone: 'warn',
      },
    ];

    this.lastUpdated = new Date();
  }
}
