import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import type { Subscription } from 'rxjs';
import type { CartItem } from '../data/cart.service';
import { CartService } from '../data/cart.service';
import { NavbarComponent } from '../shared/navbar/navbar.component';
import { FooterComponent } from '../shared/footer/footer.component';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterModule, NavbarComponent, FooterComponent],
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css'],
})
export class CartComponent implements OnInit, OnDestroy {
  items: CartItem[] = [];
  cartCount = 0;
  isLoggedIn = false;
  isAdmin = false;
  checkoutMessage = '';
  private selectedIds = new Set<number>();
  private prevItemIds = new Set<number>();
  private sub?: Subscription;

  constructor(private cartService: CartService) {}

  ngOnInit(): void {
    this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    this.isAdmin = localStorage.getItem('role') === 'admin';
    this.sub = this.cartService.items$.subscribe((list) => {
      this.items = list;
      this.syncSelection();
      this.updateCounts();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  formatVND(value: number): string {
    return value.toLocaleString('vi-VN') + ' ₫';
  }

  lineTotal(item: CartItem): number {
    return item.price * item.qty;
  }

  cartTotal(): number {
    return this.items
      .filter((it) => this.selectedIds.has(it.id))
      .reduce((sum, it) => sum + this.lineTotal(it), 0);
  }

  handleLogout(): void {
    this.isLoggedIn = false;
    this.isAdmin = false;
  }

  checkout(): void {
    if (this.selectedIds.size === 0) {
      this.checkoutMessage = 'Vui lòng chọn sản phẩm để thanh toán.';
      return;
    }
    if (this.items.length === 0) {
      return;
    }
    this.cartService.clear();
    this.selectedIds.clear();
    this.checkoutMessage = 'Cảm ơn quý khách đã ủng hộ shop!';
  }

  increase(item: CartItem): void {
    this.cartService.setQty(item.id, item.qty + 1);
  }

  decrease(item: CartItem): void {
    this.cartService.setQty(item.id, item.qty - 1);
  }

  isSelected(id: number): boolean {
    return this.selectedIds.has(id);
  }

  get selectedCount(): number {
    return this.items.filter((it) => this.selectedIds.has(it.id)).length;
  }

  get allSelected(): boolean {
    return this.items.length > 0 && this.items.every((it) => this.selectedIds.has(it.id));
  }

  toggleSelectAll(checked: boolean): void {
    this.selectedIds = checked ? new Set(this.items.map((it) => it.id)) : new Set();
  }

  toggleItem(id: number, checked: boolean): void {
    const next = new Set(this.selectedIds);
    if (checked) {
      next.add(id);
    } else {
      next.delete(id);
    }
    this.selectedIds = next;
  }

  private updateCounts(): void {
    this.cartCount = this.items.reduce((sum, it) => sum + it.qty, 0);
  }

  private syncSelection(): void {
    const prevSelected = new Set(this.selectedIds);
    const prevIds = new Set(this.prevItemIds);
    const updated = new Set<number>();

    for (const item of this.items) {
      const isNew = !prevIds.has(item.id);
      if (prevSelected.has(item.id) || isNew) {
        updated.add(item.id);
      }
    }

    this.selectedIds = updated;
    this.prevItemIds = new Set(this.items.map((it) => it.id));
  }
}
