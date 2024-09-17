import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CoalKpisComponent } from './coal-kpis.component';

describe('CoalKpisComponent', () => {
  let component: CoalKpisComponent;
  let fixture: ComponentFixture<CoalKpisComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CoalKpisComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CoalKpisComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
