import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL } from '../services/api-config';
import { Auth } from '../services/auth';

// מוסיף את הטוקן לכל בקשה לשרת שלנו. על תשובת 401 מנתק ומעביר להתחברות
export const authInterceptor: HttpInterceptorFn = (req, next) => {
    if (!req.url.startsWith(API_URL)) return next(req);

    const auth = inject(Auth);
    const router = inject(Router);
    const token = auth.token();
    const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

    return next(request).pipe(
        catchError((e) => {
            if (e instanceof HttpErrorResponse && e.status === 401) {
                auth.logout();
                router.navigate(['/login']);
            }
            return throwError(() => e);
        }),
    );
};
