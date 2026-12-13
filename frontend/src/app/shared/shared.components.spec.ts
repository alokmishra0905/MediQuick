import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Medicine } from '../core/models';
import { MedicineCardComponent, StatusBadgeComponent } from './shared.components';

const medicine: Medicine = {
  id: 1, name: 'Paracetamol 500mg', description: 'd', manufacturer: 'Acme', dosage: '500 mg', price: 3.5, stockQuantity: 4, lowStockThreshold: 10,
  requiresPrescription: true, expiryDate: '2030-01-01', imageUrl: null, categoryId: 1, categoryName: 'Pain Relief', isActive: true, isLowStock: true, isExpired: false
};

describe('MedicineCardComponent', () => {
  it('shows name, Rx badge and low stock warning', () => {
    TestBed.configureTestingModule({ imports: [MedicineCardComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(MedicineCardComponent);
    fixture.componentRef.setInput('medicine', medicine);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Paracetamol 500mg');
    expect(text).toContain('Rx required');
    expect(text).toContain('Only 4 left');
  });

  it('emits the medicine when "Add to cart" is clicked', () => {
    TestBed.configureTestingModule({ imports: [MedicineCardComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(MedicineCardComponent);
    fixture.componentRef.setInput('medicine', medicine);
    const emitted: Medicine[] = [];
    fixture.componentInstance.add.subscribe((m: Medicine) => emitted.push(m));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button').click();
    expect(emitted).toEqual([medicine]);
  });

  it('disables the button when out of stock', () => {
    TestBed.configureTestingModule({ imports: [MedicineCardComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(MedicineCardComponent);
    fixture.componentRef.setInput('medicine', { ...medicine, stockQuantity: 0 });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button').disabled).toBeTrue();
  });
});

describe('StatusBadgeComponent', () => {
  it('uses a success colour for Delivered and a danger colour for Cancelled', () => {
    TestBed.configureTestingModule({ imports: [StatusBadgeComponent] });
    const fixture = TestBed.createComponent(StatusBadgeComponent);
    fixture.componentRef.setInput('status', 'Delivered');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('span').className).toContain('text-bg-success');
    fixture.componentRef.setInput('status', 'Cancelled');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('span').className).toContain('text-bg-danger');
  });
});
