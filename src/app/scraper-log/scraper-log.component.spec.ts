import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ScraperLogComponent } from './scraper-log.component';

describe('ScraperLogComponent', () => {
  let component: ScraperLogComponent;
  let fixture: ComponentFixture<ScraperLogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ScraperLogComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ScraperLogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
