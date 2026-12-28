import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/services/auth';
import { Wins } from '../../core/services/wins';
import { WinRow } from '../win-row/win-row';

// מזהה משחק הזיכרון ב-gamesArr
const MEMORY_GAME_ID = 1;

/** השיאים של המשתמש במשחק הזיכרון: מהניקוד הגבוה לנמוך (אפיון המסכים, שקף 9). */
@Component({
  imports: [RouterLink, WinRow],
  selector: 'app-my-records',
  styleUrl: './my-records.css',
  templateUrl: './my-records.html',
})
export class MyRecords {
  private auth = inject(Auth);
  private wins = inject(Wins);

  constructor() {
    this.wins.load({
      userId: Number(this.auth.currentUser()?.idNumber ?? 0),
      gameId: MEMORY_GAME_ID,
    });
  }

  protected records = computed(() => {
    const userId = Number(this.auth.currentUser()?.idNumber ?? 0);
    return this.wins
      .winsArr()
      .filter((w) => w.userId === userId && w.gameId === MEMORY_GAME_ID)
      .sort(
        (a, b) =>
          b.points - a.points ||
          a.timeTaken - b.timeTaken ||
          new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime(),
      );
  });
}
