import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { AdminService } from '../../core/api.services';
import { AppNotification } from '../../core/models';
import { getErrorMessage } from '../../core/utils';
import { AlertComponent, LoadingComponent } from '../../shared/shared.components';

@Component({
  selector: 'mq-notifications',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, LoadingComponent, AlertComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h1 class="h3 mb-0">Notifications</h1>
      <button class="btn btn-sm btn-outline-secondary" (click)="markRead()" [disabled]="!hasUnread">Mark all as read</button>
    </div>
    <mq-loading *ngIf="loading" />
    <mq-alert [message]="error" (retry)="load()" />
    <div *ngIf="!loading && items.length === 0 && !error" class="card p-4 text-center text-muted">No notifications yet.</div>
    <div *ngFor="let n of items" class="card p-3 mb-2" [class.border-primary]="!n.isRead" [class.border]="!n.isRead">
      <div class="d-flex justify-content-between"><strong>{{ n.subject }}</strong><span class="small text-muted">{{ n.createdAt | date:'medium' }}</span></div>
      <div class="small">{{ n.message }}</div>
    </div>`
})
export class NotificationsComponent implements OnInit {
  private readonly service = inject(AdminService);
  items: AppNotification[] = [];
  loading = true;
  error: string | null = null;

  get hasUnread(): boolean { return this.items.some((n) => !n.isRead); }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.service.notifications().subscribe({
      next: (n) => { this.items = n; this.loading = false; },
      error: (e) => { this.error = getErrorMessage(e); this.loading = false; }
    });
  }

  markRead(): void {
    this.service.markNotificationsRead().subscribe({ next: () => (this.items = this.items.map((n) => ({ ...n, isRead: true }))) });
  }
}
