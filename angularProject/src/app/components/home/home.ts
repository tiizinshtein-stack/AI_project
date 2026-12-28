import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { gamesArr } from '../../core/data/games';
import { GameCard } from '../../core/models/gameCard.model';
import { CurrentGame } from '../../core/services/current-game';

@Component({
  imports: [RouterLink, RouterOutlet],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {
  private currentGame = inject(CurrentGame);
  protected games: GameCard[] = gamesArr;

  protected selectGame = (id: number) => this.currentGame.select(id);
}

