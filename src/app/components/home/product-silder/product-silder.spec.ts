import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductSilder } from './product-silder';

describe('ProductSilder', () => {
  let component: ProductSilder;
  let fixture: ComponentFixture<ProductSilder>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductSilder]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductSilder);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
