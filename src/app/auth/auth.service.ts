import { Injectable } from '@angular/core';

export type Role = 'admin' | 'user';
export type StoredUser = {
  email: string;
  password: string;
  fullName?: string;
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly loginKey = 'isLoggedIn';
  private readonly roleKey = 'role';
  private readonly usersKey = 'users';

  login(role: Role): void {
    localStorage.setItem(this.loginKey, 'true');
    localStorage.setItem(this.roleKey, role);
  }

  logout(): void {
    localStorage.removeItem(this.loginKey);
    localStorage.removeItem(this.roleKey);
  }

  isLoggedIn(): boolean {
    return localStorage.getItem(this.loginKey) === 'true';
  }

  isAdmin(): boolean {
    return localStorage.getItem(this.roleKey) === 'admin';
  }

  getUsers(): StoredUser[] {
    return this.loadUsers();
  }

  removeUser(email: string): void {
    const normalizedEmail = email.trim().toLowerCase();
    const users = this.loadUsers().filter((u) => u.email !== normalizedEmail);
    localStorage.setItem(this.usersKey, JSON.stringify(users));
  }

  register(email: string, password: string, fullName?: string): void {
    this.registerUser({
      email: email.trim(),
      password: password.trim(),
      fullName: fullName?.trim(),
    });
  }

  registerUser(user: StoredUser): void {
    const normalizedEmail = user.email.trim().toLowerCase();
    const users = this.loadUsers().filter(
      (existingUser) => existingUser.email !== normalizedEmail,
    );
    users.push({
      ...user,
      email: normalizedEmail,
    });
    localStorage.setItem(this.usersKey, JSON.stringify(users));
  }

  validateCredentials(email: string, password: string): Role | null {
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedEmail === 'admin@admin.com') {
      return password === 'admin123' ? 'admin' : null;
    }

    const users = this.loadUsers();
    const matchedUser = users.find(
      (user) => user.email === normalizedEmail && user.password === password,
    );

    return matchedUser ? 'user' : null;
  }

  private loadUsers(): StoredUser[] {
    const raw = localStorage.getItem(this.usersKey);
    return raw ? (JSON.parse(raw) as StoredUser[]) : [];
  }
}
