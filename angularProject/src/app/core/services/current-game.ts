import { Service, signal } from '@angular/core';

@Service()
export class CurrentGame {
    // המזהה של המשחק שנבחר כרגע (לפי gamesArr), או null אם לא נבחר משחק
    readonly gameId = signal<number | null>(null);

    select = (id: number) => {
        this.gameId.set(id);
    }
}
