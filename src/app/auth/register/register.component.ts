import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { FooterComponent } from '../../shared/footer/footer.component';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, FooterComponent],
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
    this.isLoggedIn = this.authService.isLoggedIn();
    this.isAdmin = this.authService.isAdmin();
  }

  handleLogout(): void {
    this.isLoggedIn = false;
    this.isAdmin = false;
  }

  onSubmit() {
    if (this.password !== this.confirmPassword) {
      alert('Mật khẩu xác nhận không khớp.');
      return;
    }

    this.authService.register(this.email, this.password, this.fullName);
    alert('Đăng ký thành công. Vui lòng đăng nhập.');
    this.router.navigate(['/login']);
  }
}
