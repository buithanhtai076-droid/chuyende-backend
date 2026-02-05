import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { FooterComponent } from '../../shared/footer/footer.component';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, FooterComponent],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnInit {
  email = '';
  password = '';
  remember = false;
  isLoggedIn = false;
  isAdmin = false;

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
      alert('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    const role = this.authService.validateCredentials(trimmedEmail, trimmedPassword);

    if (!role) {
      alert('Email hoặc mật khẩu không đúng.');
      return;
    }

    alert('Đăng nhập thành công.');
    this.authService.login(role);
    this.isLoggedIn = true;
    this.isAdmin = role === 'admin';
    this.router.navigate([role === 'admin' ? '/dashboard' : '/']);
  }
}
