import { Component, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../../core/services/api-config';

interface AiLog {
  id: number;
  createdAt: string;
  feature: string;
  costUsd: number;
  latencyMs: number;
  status: string;
}

interface AiUsageReport {
  calls: number;
  totalCostUsd: number;
  averageLatencyMs: number;
  logs: AiLog[];
}

/** עלויות ושימוש בסוכן, של המשתמשת המחוברת בלבד. */
@Component({
  imports: [DatePipe, DecimalPipe],
  selector: 'app-ai-usage',
  styleUrl: './ai-usage.css',
  templateUrl: './ai-usage.html',
})
export class AiUsage {
  private http = inject(HttpClient);

  protected report = signal<AiUsageReport | null>(null);
  protected failed = signal(false);

  constructor() {
    this.load();
  }

  private async load() {
    try {
      this.report.set(await firstValueFrom(this.http.get<AiUsageReport>(`${API_URL}/api/ai-logs/mine`)));
    } catch {
      this.failed.set(true);
    }
  }
}
