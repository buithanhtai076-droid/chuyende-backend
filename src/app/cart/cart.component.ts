import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import type { Subscription } from 'rxjs';
import type { CartItem } from '../data/cart.service';
import { CartService } from '../data/cart.service';
import { NavbarComponent } from '../shared/navbar/navbar.component';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterModule, NavbarComponent],
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css'],
})
export class CartComponent implements OnInit, OnDestroy {
  items: CartItem[] = [];
  cartCount = 0;
  isLoggedIn = false;
  isAdmin = false;
  checkoutMessage = '';
  private sub?: Subscription;

  constructor(private cartService: CartService) {}

  ngOnInit(): void {
    this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    this.isAdmin = localStorage.getItem('role') === 'admin';
    this.sub = this.cartService.items$.subscribe((list) => {
      this.items = list;
      this.updateCounts();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  formatVND(value: number): string {
    return value.toLocaleString('vi-VN') + ' VND';
  }

  lineTotal(item: CartItem): number {
    return item.price * item.qty;
  }

  cartTotal(): number {
    return this.items.reduce((sum, it) => sum + this.lineTotal(it), 0);
  }

  handleLogout(): void {
    this.isLoggedIn = false;
    this.isAdmin = false;
  }

  checkout(): void {
    if (this.items.length === 0) {
      return;
    }
    this.cartService.clear();
    this.checkoutMessage = 'Cam on quy khach da ung ho shop!';
  }

  increase(item: CartItem): void {
    this.cartService.setQty(item.id, item.qty + 1);
  }

  decrease(item: CartItem): void {
    this.cartService.setQty(item.id, item.qty - 1);
  }

  private updateCounts(): void {
    this.cartCount = this.items.reduce((sum, it) => sum + it.qty, 0);
  }
}
