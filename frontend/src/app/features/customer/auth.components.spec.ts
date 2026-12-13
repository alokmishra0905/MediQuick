import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { LoginComponent, RegisterComponent } from './auth.components';

describe('LoginComponent (form validation)', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LoginComponent, HttpClientTestingModule], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('is invalid when empty', () => expect(component.form.valid).toBeFalse());

  it('rejects a malformed email', () => {
    component.form.patchValue({ email: 'not-an-email', password: 'x' });
    expect(component.form.controls.email.hasError('email')).toBeTrue();
  });

  it('is valid with an email and password', () => {
    component.form.patchValue({ email: 'a@b.com', password: 'secret' });
    expect(component.form.valid).toBeTrue();
  });

  it('shows the validation message after submitting an empty form', () => {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.is-invalid')).not.toBeNull();
  });
});

describe('RegisterComponent (form validation)', () => {
  let component: RegisterComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RegisterComponent, HttpClientTestingModule], providers: [provideRouter([])] });
    component = TestBed.createComponent(RegisterComponent).componentInstance;
  });

  it('requires a password with letters and numbers', () => {
    component.form.controls.password.setValue('onlyletters');
    expect(component.form.controls.password.invalid).toBeTrue();
    component.form.controls.password.setValue('Letters123');
    expect(component.form.controls.password.valid).toBeTrue();
  });

  it('detects mismatching passwords', () => {
    component.form.patchValue({ password: 'Letters123', confirmPassword: 'Different1' });
    expect(component.form.hasError('mismatch')).toBeTrue();
    component.form.patchValue({ confirmPassword: 'Letters123' });
    expect(component.form.hasError('mismatch')).toBeFalse();
  });

  it('validates the phone number format', () => {
    component.form.controls.phone.setValue('abc');
    expect(component.form.controls.phone.invalid).toBeTrue();
    component.form.controls.phone.setValue('+15550100');
    expect(component.form.controls.phone.valid).toBeTrue();
  });
});
