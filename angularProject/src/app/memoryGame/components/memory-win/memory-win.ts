import { afterNextRender, Component, computed, ElementRef, inject, OnDestroy } from '@angular/core';
import { CurrentGame } from '../../../core/services/current-game';
import { Wins } from '../../../core/services/wins';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MEMORY_GAME_ID } from '../../services/game-config';

@Component({
  imports: [RouterLink, DatePipe],
  selector: 'app-memory-win',
  styleUrl: './memory-win.css',
  templateUrl: './memory-win.html',
})
export class MemoryWinPage implements OnDestroy {
  protected currentGame = inject(CurrentGame);
  protected wins = inject(Wins);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  // המזהה של הניצחון שהרגע נוסף: השורה שלו מקבלת את האנימציה
  protected newWinId = this.wins.currentWin;

  displayWins = computed(()=>{
    const gameId = this.currentGame.gameId() ?? 0;
    const sorted = this.wins.winsArr().filter(w=>w.gameId===gameId);
    return sorted.sort((a,b)=>b.points-a.points||b.timeTaken-a.timeTaken||new Date(b.playedAt).getTime()-new Date(a.playedAt).getTime())
  })

  constructor() {
    this.currentGame.select(MEMORY_GAME_ID);
    // טבלת השיאים של המשחק הזה, מהשרת
    this.wins.load({ gameId: this.currentGame.gameId() ?? 0 });
    // אחרי שהרשימה צוירה: גוללים לשורה החדשה, למקרה שהיא מחוץ למסך
    afterNextRender(() => {
      this.host.nativeElement.querySelector('.is-new')?.scrollIntoView({ block: 'nearest' });
    });
  }

  ngOnDestroy(): void {
    // כדי שבכניסה הבאה לעמוד האנימציה לא תחזור על ניצחון ישן
    this.wins.currentWin.set(null);
  }
}
