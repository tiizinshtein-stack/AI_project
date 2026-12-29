import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Auth } from '../../core/services/auth';
import { Wins } from '../../core/services/wins';
import { Goals } from '../../core/services/goals';
import { gamesArr } from '../../core/data/games';

// מזהה משחק הזיכרון ב-gamesArr
const MEMORY_GAME_ID = 1;

/** השיאים של המשתמש במשחק הזיכרון: מהניקוד הגבוה לנמוך (אפיון המסכים, שקף 9). */
@Component({
  imports: [DatePipe],
  selector: 'app-my-records',
  styleUrl: './my-records.css',
  templateUrl: './my-records.html',
})
export class MyRecords {
  private auth = inject(Auth);
  private wins = inject(Wins);
  private goalsService = inject(Goals);
  protected goals = this.goalsService.goals;

  constructor() {
    this.goalsService.load();
    this.wins.load({
      userId: Number(this.auth.currentUser()?.idNumber ?? 0),
      gameId: MEMORY_GAME_ID,
    });
  }

  protected gameTitle(gameId: number): string {
    return gamesArr.find((g) => g.id === gameId)?.title ?? '';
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
