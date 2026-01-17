import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'],
})
export class RegisterComponent implements OnInit {
  fullName = '';
  email = '';
  password = '';
  confirmPassword = '';
  isLoggedIn = false;
  isAdmin = false;
  cartCount = 0;

  constructor(private router: Router, private authService: AuthService) {}

  ngOnInit(): void {
    this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    this.isAdmin = localStorage.getItem('role') === 'admin';
  }

  onSubmit() {
    const trimmedName = this.fullName.trim();
    const trimmedEmail = this.email.trim().toLowerCase();
    const password = this.password.trim();
    const confirmPassword = this.confirmPassword.trim();

    if (!trimmedName || !trimmedEmail || !password || !confirmPassword) {
      alert('Vui long nhap day du thong tin.');
      return;
    }

    if (password !== confirmPassword) {
      alert('Mat khau xac nhan khong khop.');
      return;
    }

    this.authService.registerUser({
      fullName: trimmedName,
      email: trimmedEmail,
      password,
    });
    alert('Dang ky thanh cong voi email: ' + trimmedEmail);
    this.router.navigate(['/login']);
  }

  handleLogout(): void {
    this.isLoggedIn = false;
    this.isAdmin = false;
  }
}
