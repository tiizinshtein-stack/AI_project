import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Win } from '../../core/models/win.model';

/** שורת ניצחון אחת, כמו ברשימות בשקפים 9 ו-10 באפיון המסכים. */
@Component({
  imports: [DatePipe],
  selector: 'app-win-row',
  styleUrl: './win-row.css',
  templateUrl: './win-row.html',
})
export class WinRow {
  win = input.required<Win>();
}
