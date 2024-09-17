import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BlendChangeComponent } from './blend-change.component';

describe('BlendChangeComponent', () => {
  let component: BlendChangeComponent;
  let fixture: ComponentFixture<BlendChangeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [BlendChangeComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(BlendChangeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
