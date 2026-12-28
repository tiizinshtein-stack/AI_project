import { TimerGameTimePipe } from './game-time-pipe';

describe('TimerGameTimePipe', () => {
  const pipe = new TimerGameTimePipe();

  it('create an instance', () => {
    expect(pipe).toBeTruthy();
  });

  it('formats seconds as mm:ss', () => {
    expect(pipe.transform(0)).toBe('00:00');
    expect(pipe.transform(65)).toBe('01:05');
    expect(pipe.transform(150)).toBe('02:30');
  });
});
