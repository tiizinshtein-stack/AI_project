import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WinRow } from './win-row';

describe('WinRow', () => {
  let fixture: ComponentFixture<WinRow>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WinRow] }).compileComponents();
    fixture = TestBed.createComponent(WinRow);
    fixture.componentRef.setInput('win', {
      gameId: 1, gameNumber: 3, id: 1, userId: 1, points: 90,
      timeTaken: 13, level: 2, playedAt: '2026-12-06T01:41:00',
    });
    await fixture.whenStable();
  });

  it('shows the win details', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('נקודות: 90');
    expect(text).toContain('06.12.2026');
    expect(text).toContain('מספר משחק: 3');
  });
});
