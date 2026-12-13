import { DatePipe, NgIf } from '@angular/common';
import { Component, Input, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { PrescriptionService } from '../../core/api.services';
import { AuthService } from '../../core/auth.service';
import { Prescription } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-prescription-review',
  standalone: true,
  imports: [FormsModule, NgIf, RouterLink, DatePipe, LoadingComponent, AlertComponent, StatusBadgeComponent],
  template: `
    <a [routerLink]="back" class="small">&larr; Back to list</a>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" />
    <div *ngIf="p" class="row g-3 mt-1">
      <div class="col-lg-5">
        <div class="card p-3">
          <div class="d-flex justify-content-between"><h1 class="h4">Prescription #{{ p.id }}</h1><mq-status-badge [status]="p.status" /></div>
          <dl class="row small mb-0">
            <dt class="col-5">Customer</dt><dd class="col-7">{{ p.customerName }}</dd>
            <dt class="col-5">Patient</dt><dd class="col-7">{{ p.patientName }}</dd>
            <dt class="col-5">Doctor</dt><dd class="col-7">Dr. {{ p.doctorName }}</dd>
            <dt class="col-5">Uploaded</dt><dd class="col-7">{{ p.uploadedAt | date:'medium' }}</dd>
            <dt class="col-5" *ngIf="p.reviewedBy">Reviewed by</dt><dd class="col-7" *ngIf="p.reviewedBy">{{ p.reviewedBy }} ({{ p.reviewedAt | date:'short' }})</dd>
            <dt class="col-5" *ngIf="p.reviewNote">Note</dt><dd class="col-7" *ngIf="p.reviewNote">{{ p.reviewNote }}</dd>
          </dl>
          <ng-container *ngIf="canReview">
            <hr />
            <label for="note" class="form-label">Pharmacist note (required when rejecting)</label>
            <textarea id="note" rows="3" class="form-control mb-2" [(ngModel)]="note" maxlength="500"></textarea>
            <div class="d-flex gap-2">
              <button class="btn btn-success" [disabled]="saving" (click)="review(true)">Approve</button>
              <button class="btn btn-danger" [disabled]="saving || !note.trim()" (click)="review(false)">Reject</button>
            </div>
          </ng-container>
        </div>
      </div>
      <div class="col-lg-7">
        <div class="card p-2" style="min-height:420px">
          <mq-loading *ngIf="fileLoading" text="Loading file..." />
          <img *ngIf="isImage && imageUrl" [src]="imageUrl" class="img-fluid" alt="Uploaded prescription" />
          <iframe *ngIf="!isImage && pdfUrl" [src]="pdfUrl" title="Uploaded prescription (PDF)" style="width:100%;height:520px;border:0"></iframe>
          <mq-alert [message]="fileError" />
        </div>
      </div>
    </div>`
})
export class PrescriptionReviewComponent implements OnInit, OnDestroy {
  @Input() id!: string;

  private readonly service = inject(PrescriptionService);
  private readonly auth = inject(AuthService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  p: Prescription | null = null;
  note = '';
  loading = true;
  saving = false;
  fileLoading = true;
  error: string | null = null;
  fileError: string | null = null;
  imageUrl: string | null = null;
  pdfUrl: SafeResourceUrl | null = null;
  isImage = false;
  private objectUrl: string | null = null;

  readonly back = this.auth.hasRole('Pharmacist') ? '/pharmacist/prescriptions' : '/admin/prescriptions';
  get canReview(): boolean { return this.auth.hasRole('Pharmacist') && this.p?.status === 'Pending'; }

  ngOnInit(): void {
    const id = Number(this.id);
    this.service.get(id).subscribe({
      next: (p) => { this.p = p; this.loading = false; this.isImage = p.contentType.startsWith('image/'); },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; this.fileLoading = false; }
    });
    this.service.file(id).subscribe({
      next: (blob) => {
        this.objectUrl = URL.createObjectURL(blob);
        // Safe: the URL is a blob created by this page from our own authenticated API response.
        if (blob.type.startsWith('image/')) { this.isImage = true; this.imageUrl = this.objectUrl; }
        else { this.isImage = false; this.pdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.objectUrl); }
        this.fileLoading = false;
      },
      error: (e) => { this.fileError = getErrorMessage(e); this.fileLoading = false; }
    });
  }

  ngOnDestroy(): void { if (this.objectUrl) URL.revokeObjectURL(this.objectUrl); }

  review(approve: boolean): void {
    if (!this.p) return;
    this.saving = true;
    this.service.review(this.p.id, approve, this.note.trim()).subscribe({
      next: (u) => {
        this.toast.success(`Prescription ${u.status.toLowerCase()}. The customer has been notified.`);
        this.router.navigate([this.back]);
      },
      error: (e) => { this.toast.error(getErrorMessage(e)); this.saving = false; }
    });
  }
}
