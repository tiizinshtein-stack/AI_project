import { Component, inject, signal } from '@angular/core';
import { Auth } from '../../core/services/auth';
import { Router, RouterLink } from '@angular/router';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { from, map, Observable, of, switchMap, timer } from 'rxjs';
import { RegisterData } from '../../core/models/register-data.model';

// זמן המתנה אחרי הקלדה לפני בדיקה מול השרת
const VALIDATION_DEBOUNCE_MS = 400;

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  private authService = inject(Auth);
  private router = inject(Router);
  error = signal('');

  // ולידטור אסינכרוני: בודק מול השרת אם שם המשתמש תפוס.
  // timer מושהה: הקלדה חדשה מבטלת את ההמתנה, כך שנשלחת בקשה רק אחרי הפסקה בהקלדה.
  notExistsUsernameValidator = (control: AbstractControl): Observable<ValidationErrors | null> => {
    const username = control.value?.trim();
    if (!username) {
      return of(null);
    }
    return timer(VALIDATION_DEBOUNCE_MS).pipe(
      switchMap(() => from(this.authService.usernameExists(username))),
      map((exists) => (exists ? { usernameExists: true } : null)),
    );
  };

  // בדיקת פורמט סינכרונית
  phoneNumberValidator = (control: AbstractControl): ValidationErrors | null => {
    const phoneNumber = control.value?.trim();
    if (!phoneNumber) {
      return null;
    }
    return /^0\d{8,9}$/.test(phoneNumber) ? null : { invalidPhoneNumber: true };
  };

  // ולידטור אסינכרוני: בודק מול השרת אם הטלפון כבר רשום
  notExistsPhoneValidator = (control: AbstractControl): Observable<ValidationErrors | null> => {
    const phoneNumber = control.value?.trim();
    if (!phoneNumber || !/^0\d{8,9}$/.test(phoneNumber)) {
      return of(null);
    }
    return timer(VALIDATION_DEBOUNCE_MS).pipe(
      switchMap(() => from(this.authService.phoneExists(phoneNumber))),
      map((exists) => (exists ? { phoneNumberExists: true } : null)),
    );
  };

  registerForm = new FormGroup({
    firstName: new FormControl<string | null>(null, [Validators.required, Validators.minLength(2)]),
    lastName: new FormControl<string | null>(null, [Validators.required, Validators.minLength(2)]),
    username: new FormControl<string | null>(null, [Validators.required, Validators.minLength(3)], [this.notExistsUsernameValidator]),
    phoneNumber: new FormControl<string | null>(null, [Validators.required, this.phoneNumberValidator], [this.notExistsPhoneValidator]),
    email: new FormControl<string | null>(null, [Validators.required, Validators.email]),
    idNumber: new FormControl<string | null>(null, [Validators.required, Validators.pattern(/^\d{9}$/)]),
  })



  loading = signal(false);

  async onSubmit(): Promise<void> {
    if (this.loading()) return;
    // טופס לא תקין (או בדיקות שרת עדיין רצות): מסמנים שדות ויוצאים
    if (this.registerForm.invalid || this.registerForm.pending) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const body: RegisterData = {
      firstName: this.registerForm.value.firstName!,
      lastName: this.registerForm.value.lastName!,
      username: this.registerForm.value.username!,
      phoneNumber: this.registerForm.value.phoneNumber!,
      email: this.registerForm.value.email!,
      idNumber: this.registerForm.value.idNumber!,
    };

    this.loading.set(true);
    let result;
    try {
      result = await this.authService.register(body);
    } finally {
      this.loading.set(false);
    }

    switch (result) {
      case 'ok':
        this.error.set('');
        this.router.navigate(['/home']);
        break;
      case 'conflict':
        this.error.set('הפרטים שהוזנו כבר רשומים במערכת');
        break;
      case 'invalid':
        this.error.set('ההרשמה הצליחה אך ההתחברות נכשלה, נסו להתחבר.');
        break;
      case 'server off':
        this.error.set('שרת לא פעיל, נסו מאוחר יותר.');
        break;
      default:
        this.error.set('שגיאה, נסו מאוחר יותר.');
    }
  }
}
