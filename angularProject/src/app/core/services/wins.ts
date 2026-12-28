import { inject, Service, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Win } from '../models/win.model';
import { API_URL } from './api-config';

// ניצחון חדש: ה-id מוקצה בשרת
export type NewWin = Omit<Win, 'id'>;

@Service()
export class Wins {
    private http = inject(HttpClient);

    readonly winsArr = signal<Win[]>([])
    readonly currentWin = signal<number|null>(null)

    // טוען מהשרת את רשימת הניצחונות. בלי פרמטרים מקבלים הכול (טבלת שיאים)
    load = async (filter: { userId?: number; gameId?: number } = {}): Promise<void> => {
        const params: Record<string, number> = {};
        if (filter.userId !== undefined) params['userId'] = filter.userId;
        if (filter.gameId !== undefined) params['gameId'] = filter.gameId;
        try {
            const arr = await firstValueFrom(this.http.get<Win[]>(`${API_URL}/api/wins`, { params }));
            this.winsArr.set(arr);
        }
        catch {
            this.winsArr.set([]);
        }
    }

    // שומר ניצחון בשרת ומחזיר את הניצחון עם ה-id שהשרת הקצה. null אם השמירה נכשלה
    addWin = async (w: NewWin): Promise<Win | null> => {
        try {
            const saved = await firstValueFrom(this.http.post<Win>(`${API_URL}/api/wins`, w));
            this.winsArr.update((arr) => [...arr, saved]);
            this.currentWin.set(saved.id);
            return saved;
        }
        catch {
            return null;
        }
    }
}
