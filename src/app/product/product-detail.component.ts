import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { NavbarComponent } from '../shared/navbar/navbar.component';
import { FooterComponent } from '../shared/footer/footer.component';
import { ProductService } from '../data/product.service';
import { CartService } from '../data/cart.service';
import type { Book } from '../data/books';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, NavbarComponent, FooterComponent],
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.css'],
})
export class ProductDetailComponent implements OnInit, OnDestroy {
  book?: Book;
  isLoggedIn = false;
  isAdmin = false;
  cartCount = 0;
  private sub?: Subscription;
  private cartSub?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productService: ProductService,
    private cartService: CartService,
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.sub = this.productService.products$.subscribe((list) => {
      this.book = list.find((b) => b.id === id);
    });
    this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    this.isAdmin = localStorage.getItem('role') === 'admin';
    this.cartSub = this.cartService.items$.subscribe(
      (items) => (this.cartCount = items.reduce((sum, it) => sum + it.qty, 0)),
    );
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.cartSub?.unsubscribe();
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

  addToCart(): void {
    if (!this.book) return;
    this.cartService.add(this.book);
    this.router.navigate(['/cart']);
  }
}
