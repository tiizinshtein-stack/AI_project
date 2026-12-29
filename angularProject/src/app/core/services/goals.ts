import { inject, Service, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Goal } from '../models/agent.model';
import { API_URL } from './api-config';

@Service()
export class Goals {
    private http = inject(HttpClient);

    readonly goals = signal<Goal[]>([]);

    // טוען את היעדים של המשתמשת המחוברת. השרת מזהה אותה לפי הטוקן
    load = async (): Promise<void> => {
        try {
            const list = await firstValueFrom(this.http.get<Goal[]>(`${API_URL}/api/goals/mine`));
            this.goals.set([...list].reverse()); // החדש ביותר ראשון
        }
        catch {
            this.goals.set([]);
        }
    }

    clear = () => this.goals.set([]);
}
