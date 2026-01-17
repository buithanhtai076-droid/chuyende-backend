import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
})
export class NavbarComponent implements OnInit {
  @Input() search = '';
  @Output() searchChange = new EventEmitter<string>();

  @Input() cartCount = 0;

  @Input() isLoggedIn = false;
  @Input() isAdmin = false;
  @Output() logoutClicked = new EventEmitter<void>();

  constructor(private router: Router) {}

  ngOnInit(): void {
    if (!this.isLoggedIn) {
      this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    }
    if (!this.isAdmin) {
      this.isAdmin = localStorage.getItem('role') === 'admin';
    }
  }

  onSearchChange(value: string): void {
    this.search = value;
    this.searchChange.emit(value);
  }

  goToCart(): void {
    this.router.navigate(['/cart']);
  }

  logout(): void {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('role');
    this.isLoggedIn = false;
    this.isAdmin = false;
    this.logoutClicked.emit();
  }
}
