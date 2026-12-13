import { AsyncPipe, NgFor } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './layout/navbar.component';
import { ToastService } from './core/toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, AsyncPipe, NgFor],
  template: `
    <mq-navbar />
    <main class="container py-4"><router-outlet /></main>
    <footer class="text-center text-muted small py-4">
      &copy; MediQuick demo pharmacy &middot; Training project. Not a real pharmacy: no medical advice is given.
    </footer>
    <div class="toast-container position-fixed bottom-0 end-0 p-3" aria-live="polite">
      <div *ngFor="let t of toast.toasts$ | async" class="toast show align-items-center border-0 mb-2"
           [class.text-bg-success]="t.kind === 'success'" [class.text-bg-danger]="t.kind === 'danger'" [class.text-bg-primary]="t.kind === 'info'" role="status">
        <div class="d-flex">
          <div class="toast-body">{{ t.text }}</div>
          <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Close" (click)="toast.dismiss(t.id)"></button>
        </div>
      </div>
    </div>`
})
export class AppComponent {
  readonly toast = inject(ToastService);
}
