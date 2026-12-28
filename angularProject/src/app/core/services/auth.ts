import { inject, Service, signal } from '@angular/core';
import { User } from '../models/user.model';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { API_URL } from './api-config';
import { firstValueFrom } from 'rxjs';
import { RegisterData } from '../models/register-data.model';

const CURRENT_KEY = 'currentUser';

export type LoginResult = 'ok' | 'invalid' | 'server error' | 'error' | 'server off'
export type RegisterResult = 'ok' | 'conflict' | 'server error' | 'error' | 'server off'


@Service()
export class Auth {
    private http = inject(HttpClient)

    userFromLS = (): User | null => {
        try {
            const user = localStorage.getItem(CURRENT_KEY)
            if (user)
                return JSON.parse(user);
            else
                return null
        }
        catch {
            return null;
        }
    }

    public currentUser = signal<User | null>(this.userFromLS());

    login = async (un: string, pn: string): Promise<LoginResult> => {
        try {
            const user = await firstValueFrom(this.http.post<User>(`${API_URL}/api/auth/login`, { username: un, phoneNumber: pn }));
            this.currentUser.set(user);
            localStorage.setItem(CURRENT_KEY, JSON.stringify(user))
            return 'ok'
        }
        catch (e) {
            if (e instanceof HttpErrorResponse && e.status === 401)
                return 'invalid';
            else if (e instanceof HttpErrorResponse && e.status === 500)
                return 'server error';
            else if (e instanceof HttpErrorResponse && e.status === 0)
                return 'server off'
            return 'error'
        }

    }

    register = async (body: RegisterData): Promise<RegisterResult|LoginResult> => {
        try {
            await firstValueFrom(this.http.post(`${API_URL}/api/auth/register`, body));
            return this.login(body.username,body.phoneNumber);
        }
        catch (e) {
            if (e instanceof HttpErrorResponse && e.status === 409)
                return 'conflict';
            else if (e instanceof HttpErrorResponse && e.status === 500)
                return 'server error';
            else if (e instanceof HttpErrorResponse && e.status === 0)
                return 'server off'
            return 'error'
        }
    }

    logout = () => {
        this.currentUser.set(null);
        localStorage.removeItem(CURRENT_KEY);
    }

    usernameExists = async (username: string): Promise<boolean> => {
        try {
            return await firstValueFrom(this.http.get<boolean>(`${API_URL}/api/auth/username-exists`, { params: { username } }))
        }
        catch {
            return false;
        }
    }

    phoneExists = async (phoneNumber: string): Promise<boolean> => {
        try {
            return await firstValueFrom(this.http.get<boolean>(`${API_URL}/api/auth/phone-exists`, { params: { phoneNumber } }))
        }
        catch {
            return false;
        }
    }

}
