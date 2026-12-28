import { Component, inject, signal } from '@angular/core';
import { Auth } from '../../core/services/auth';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';


@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private authService = inject(Auth);
  private router = inject(Router);
  phoneNumber = signal('');
  username = signal('');
  error = signal('');
  // true בזמן שהבקשה לשרת בדרך: מונע שליחה כפולה
  loading = signal(false);

  async onSubmit(): Promise<void> {
    if (this.loading()) return;
    const phone = this.phoneNumber().trim();
    const user = this.username().trim();
    this.error.set('');
    if (!user) {
      this.error.set('יש להזין שם משתמש');
      return;
    }
    if (!phone) {
      this.error.set('יש להזין מספר טלפון');
      return;
    }
    this.loading.set(true);
    let result;
    try {
      result = await this.authService.login(user, phone);
    } finally {
      this.loading.set(false);
    }

    switch (result) {
      case 'ok':
        this.router.navigate(['/home']);
        break;
      case 'invalid':
        this.error.set('שם משתמש או מספר טלפון שגויים');
        break;
      case 'server error':
        this.error.set('שגיאת שרת, נסן מאוחר יותר.');
        break;
      case 'server off':
        this.error.set('שרת לא פעיל, נסן מאוחר יותר.');
        break;
      case 'error':
        this.error.set('שגיאה , נסן מאוחר יותר.');
        break;
    }
  }


}
