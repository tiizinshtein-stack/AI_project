import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Wins } from './wins';

describe('Win', () => {
  let service: Wins;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    service = TestBed.inject(Wins);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
