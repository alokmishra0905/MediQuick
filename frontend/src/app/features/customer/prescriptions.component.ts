import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PrescriptionService } from '../../core/api.services';
import { Prescription } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png'];

@Component({
  selector: 'mq-prescriptions',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, NgFor, DatePipe, LoadingComponent, AlertComponent, StatusBadgeComponent],
  template: `
    <h1 class="h3 mb-3">Prescriptions</h1>
    <div class="row g-4">
      <div class="col-lg-5">
        <form class="card p-3" [formGroup]="form" (ngSubmit)="upload()" novalidate>
          <h2 class="h5">Upload a prescription</h2>
          <p class="small text-muted">PDF, JPG or PNG, up to 5 MB. A pharmacist will review it. (Use fake demo data - this is a training project.)</p>
          <mq-alert [message]="error" />
          <div class="mb-2">
            <label for="patient" class="form-label">Patient name</label>
            <input id="patient" class="form-control" formControlName="patientName" [class.is-invalid]="bad('patientName')" />
            <div class="invalid-feedback">Patient name is required.</div>
          </div>
          <div class="mb-2">
            <label for="doctor" class="form-label">Doctor name</label>
            <input id="doctor" class="form-control" formControlName="doctorName" [class.is-invalid]="bad('doctorName')" />
            <div class="invalid-feedback">Doctor name is required.</div>
          </div>
          <div class="mb-3">
            <label for="file" class="form-label">Prescription file</label>
            <input id="file" type="file" class="form-control" accept=".pdf,.jpg,.jpeg,.png" (change)="onFile($event)" [class.is-invalid]="!!fileError" />
            <div class="invalid-feedback">{{ fileError }}</div>
          </div>
          <button class="btn btn-primary" type="submit" [disabled]="uploading">
            <span *ngIf="uploading" class="spinner-border spinner-border-sm me-2"></span>Upload
          </button>
        </form>
      </div>
      <div class="col-lg-7">
        <mq-loading *ngIf="loading" />
        <mq-alert [message]="loadError" (retry)="load()" />
        <div *ngIf="!loading && items.length === 0" class="card p-4 text-center text-muted">You have not uploaded any prescriptions yet.</div>
        <div *ngFor="let p of items" class="card p-3 mb-2">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <strong>#{{ p.id }} - {{ p.patientName }}</strong>
              <div class="small text-muted">Dr. {{ p.doctorName }} &middot; {{ p.originalFileName }} &middot; {{ p.uploadedAt | date:'medium' }}</div>
              <div *ngIf="p.reviewNote" class="small mt-1">Pharmacist note: {{ p.reviewNote }}</div>
            </div>
            <mq-status-badge [status]="p.status" />
          </div>
          <div class="mt-2"><button class="btn btn-sm btn-outline-primary" (click)="view(p)">View file</button></div>
        </div>
      </div>
    </div>`
})
export class PrescriptionsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(PrescriptionService);
  private readonly toast = inject(ToastService);

  items: Prescription[] = [];
  loading = true;
  uploading = false;
  loadError: string | null = null;
  error: string | null = null;
  fileError: string | null = null;
  private file: File | null = null;

  readonly form = this.fb.nonNullable.group({
    patientName: ['', [Validators.required, Validators.maxLength(100)]],
    doctorName: ['', [Validators.required, Validators.maxLength(100)]]
  });

  ngOnInit(): void { this.load(); }

  bad(name: 'patientName' | 'doctorName'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  load(): void {
    this.loading = true;
    this.loadError = null;
    this.service.mine().subscribe({
      next: (r) => { this.items = r; this.loading = false; },
      error: (e) => { this.loadError = getErrorMessage(e); this.loading = false; }
    });
  }

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.file = null;
    this.fileError = null;
    if (!file) return;
    if (!ALLOWED.includes(file.type)) this.fileError = 'Only PDF, JPG and PNG files are allowed.';
    else if (file.size > MAX_BYTES) this.fileError = 'The file is larger than 5 MB.';
    else this.file = file;
  }

  upload(): void {
    this.error = null;
    if (!this.file && !this.fileError) this.fileError = 'Please choose a file.';
    if (this.form.invalid || !this.file) { this.form.markAllAsTouched(); return; }
    this.uploading = true;
    const { patientName, doctorName } = this.form.getRawValue();
    this.service.upload(patientName, doctorName, this.file).subscribe({
      next: () => {
        this.toast.success('Prescription uploaded. A pharmacist will review it soon.');
        this.form.reset();
        this.file = null;
        this.uploading = false;
        this.load();
      },
      error: (e) => { this.error = getErrorMessage(e); this.uploading = false; }
    });
  }

  view(p: Prescription): void {
    this.service.file(p.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener');
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: (e) => this.toast.error(getErrorMessage(e))
    });
  }
}
