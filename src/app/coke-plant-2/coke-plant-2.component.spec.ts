import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CokePlant2Component } from './coke-plant-2.component';

describe('CokePlant2Component', () => {
  let component: CokePlant2Component;
  let fixture: ComponentFixture<CokePlant2Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CokePlant2Component]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CokePlant2Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
