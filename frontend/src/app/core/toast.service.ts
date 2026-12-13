import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface Toast { id: number; text: string; kind: 'success' | 'danger' | 'info'; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly subject = new BehaviorSubject<Toast[]>([]);
  readonly toasts$ = this.subject.asObservable();

  success(text: string): void { this.push(text, 'success'); }
  error(text: string): void { this.push(text, 'danger'); }
  info(text: string): void { this.push(text, 'info'); }

  dismiss(id: number): void { this.subject.next(this.subject.value.filter((t) => t.id !== id)); }

  private push(text: string, kind: Toast['kind']): void {
    const toast = { id: this.nextId++, text, kind };
    this.subject.next([...this.subject.value, toast]);
    setTimeout(() => this.dismiss(toast.id), 4500);
  }
}
