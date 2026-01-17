import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnInit {
  // login fields
  email = '';
  password = '';
  remember = false;
  isLoggedIn = false;
  isAdmin = false;

  // navbar fields
  search = '';
  cartCount = 0;

  constructor(private router: Router, private authService: AuthService) {}

  ngOnInit(): void {
    this.isLoggedIn = this.authService.isLoggedIn();
    this.isAdmin = this.authService.isAdmin();
  }

  handleLogout(): void {
    this.isLoggedIn = false;
    this.isAdmin = false;
  }

  onSubmit() {
    const trimmedEmail = this.email.trim().toLowerCase();
    const trimmedPassword = this.password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      alert('Vui long nhap day du email va mat khau.');
      return;
    }

    const role = this.authService.validateCredentials(
      trimmedEmail,
      trimmedPassword,
    );

    if (!role) {
      alert('Email hoac mat khau khong dung.');
      return;
    }

    alert('Dang nhap thanh cong.');
    this.authService.login(role);
    this.isLoggedIn = true;
    this.isAdmin = role === 'admin';
    this.router.navigate([role === 'admin' ? '/dashboard' : '/']);
  }
}
