import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MemoryWinPage } from './memory-win';

describe('MemoryWinPage', () => {
  let component: MemoryWinPage;
  let fixture: ComponentFixture<MemoryWinPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MemoryWinPage],
    }).compileComponents();

    fixture = TestBed.createComponent(MemoryWinPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
