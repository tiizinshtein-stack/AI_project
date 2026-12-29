import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { Agent } from '../../core/services/agent'; import { Auth } from '../../core/services/auth';
import { Wins } from '../../core/services/wins';
import { gamesArr } from '../../core/data/games';
import { WinRow } from '../win-row/win-row';

type SortKey = 'highest' | 'lowest' | 'newest' | 'oldest';

/** היסטוריית המשחקים של המשתמש, עם מיון וסינון לפי משחק (אפיון המסכים, שקף 10). */
@Component({
  imports: [WinRow],
  selector: 'app-history',
  styleUrl: './history.css',
  templateUrl: './history.html',
})
export class HistoryGames {
  private auth = inject(Auth);
  private wins = inject(Wins);
  private agent = inject(Agent);

  protected games = gamesArr;
  protected sortOptions: { key: SortKey; label: string }[] = [
    { key: 'highest', label: 'מהגבוה לנמוך' },
    { key: 'lowest', label: 'מנמוך לגבוה' },
    { key: 'newest', label: 'הכי חדש' },
    { key: 'oldest', label: 'הכי ישן' },
  ];

  protected sortKey = signal<SortKey>('newest');
  // null = כל המשחקים
  protected gameId = signal<number | null>(null);

  constructor() {
    this.wins.load({ userId: Number(this.auth.currentUser()?.idNumber ?? 0) });
        // רושמים בסרוויס שתי פונקציות, כדי שהסוכן יוכל למיין ולסנן
    this.agent.registerHistory({
      setSort: value => this.sortKey.set(value),
      setGameFilter: id => this.gameId.set(id),
    });
    // כשעוזבים את העמוד מבטלים את הרישום
    inject(DestroyRef).onDestroy(() => this.agent.unregisterHistory());
  }

  protected history = computed(() => {
    const userId = Number(this.auth.currentUser()?.idNumber ?? 0);
    const gameId = this.gameId();
    const time = (iso: string) => new Date(iso).getTime();
    const compare: Record<SortKey, (a: { points: number; playedAt: string }, b: { points: number; playedAt: string }) => number> = {
      highest: (a, b) => b.points - a.points,
      lowest: (a, b) => a.points - b.points,
      newest: (a, b) => time(b.playedAt) - time(a.playedAt),
      oldest: (a, b) => time(a.playedAt) - time(b.playedAt),
    };
    return this.wins
      .winsArr()
      .filter((w) => w.userId === userId && (gameId === null || w.gameId === gameId))
      .sort(compare[this.sortKey()]);
  });
}
