import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CokePlant3Component } from './coke-plant-3.component';

describe('CokePlant3Component', () => {
  let component: CokePlant3Component;
  let fixture: ComponentFixture<CokePlant3Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CokePlant3Component]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CokePlant3Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
