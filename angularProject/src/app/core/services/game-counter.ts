import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api-config';

@Service()
export class GameCounter {
    private http = inject(HttpClient);

    // נקרא בכל כניסה למשחק חדש: השרת מעלה את המונה של השחקן במשחק הזה ומחזיר את המספר החדש
    next = async (userId: number, gameId: number): Promise<number> => {
        try {
            return await firstValueFrom(
                this.http.post<number>(`${API_URL}/api/game-counter/next`, null, { params: { userId, gameId } })
            );
        }
        catch {
            return 0;
        }
    }
}
