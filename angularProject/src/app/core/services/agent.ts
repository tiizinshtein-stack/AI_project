import { computed, effect, inject, Service, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AgentAction, AgentResponse, ChatMessage, GoalSuggestion } from '../models/agent.model';
import { gamesArr } from '../data/games';
import { API_URL } from './api-config';
import { Auth } from './auth';
import { Goals } from './goals';

// רשימות סגורות: בדיקה נוספת לפני ביצוע פעולה שהגיעה מהמודל
const ROUTES = ['/home', '/memory-game/setup', '/memory-game/play/1', '/memory-game/play/2',
    '/memory-game/play/3', '/history-games', '/my-records', '/profile'];
const ELEMENT_IDS = ['profile-phone', 'profile-email', 'history-sort', 'history-filter',
    'memory-levels', 'my-goals'];
const SORT_VALUES = ['highest', 'lowest', 'newest', 'oldest'] as const;

export type SortValue = (typeof SORT_VALUES)[number];

// הפונקציות שעמוד ההיסטוריה רושם בסרוויס (משימה 7.3)
export interface HistoryHandlers {
    setSort: (value: SortValue) => void;
    setGameFilter: (gameId: number | null) => void;
}

// מה שמחכה לאישור המשתמשת
export interface PendingApproval {
    workflowId: string;
    goal: GoalSuggestion;
}

@Service()
export class Agent {
    private http = inject(HttpClient);
    private router = inject(Router);
    private auth = inject(Auth);
    private goals = inject(Goals);

    isOpen = signal(false);                          // האם חלון הצ'אט פתוח
    messages = signal<ChatMessage[]>([]);
    loading = signal(false);                         // מחכים לתשובה
    pending = signal<PendingApproval | null>(null);  // יעד שמחכה לאישור

    private historyHandlers: HistoryHandlers | null = null;
    private username = computed(() => this.auth.currentUser()?.username ?? null);

    constructor() {
        // כשמתחלפת המשתמשת (או בהתנתקות) מוחקים את השיחה, כדי שלא תראה שיחה של אחרת
        effect(() => {
            this.username();
            this.messages.set([]);
            this.pending.set(null);
            this.isOpen.set(false);
            this.goals.clear();
        });
    }

    registerHistory(handlers: HistoryHandlers) {
        this.historyHandlers = handlers;
    }

    unregisterHistory() {
        this.historyHandlers = null;
    }

    // שליחה 1: הודעה חדשה לסוכן
    async sendMessage(text: string) {
        this.addMessage('user', text);
        await this.post('chat', { message: text, currentRoute: this.router.url });
    }

    // שליחה 2: התשובה לכרטיס האישור
    async answerApproval(approved: boolean, feedback?: string) {
        const pending = this.pending();
        if (!pending) return;                        // אין מה לאשר

        this.addMessage('user', approved ? 'אישור' : feedback || 'ביטול');
        await this.post('coach/resume',
            { workflowId: pending.workflowId, approved, feedback: feedback ?? null });
    }

    // החלק המשותף לשתי השליחות
    private async post(path: string, body: object) {
        this.loading.set(true);
        try {
            const headers = new HttpHeaders({ 'X-Trace-Id': crypto.randomUUID() });
            // את הטוקן מוסיף ה-interceptor
            const res = await firstValueFrom(
                this.http.post<AgentResponse>(`${API_URL}/api/agent/${path}`, body, { headers }));
            await this.handleResponse(res);
        } catch (e) {
            this.addMessage('agent', this.errorText(e));
        } finally {
            this.loading.set(false);                 // רץ תמיד, גם אחרי שגיאה
        }
    }

    private async handleResponse(res: AgentResponse) {
        this.addMessage('agent', res.reply);

        if (res.status === 'needs_confirmation' && res.workflowId && res.goal)
            this.pending.set({ workflowId: res.workflowId, goal: res.goal });
        else
            this.pending.set(null);

        // טוענים את היעדים לפני הניווט, כדי שהיעד החדש יופיע גם אם כבר נמצאים בעמוד
        if (res.actions?.some(a => a.route === '/my-records'))
            await this.goals.load();

        await this.executeActions(res.actions ?? []);
    }

    // מבצעת את הפעולות אחת אחרי השנייה
    private async executeActions(actions: AgentAction[]) {
        for (const action of actions) {
            switch (action.type) {
                case 'navigate':
                    if (action.route && ROUTES.includes(action.route))
                        // await: מחכים שהעמוד החדש ייטען לפני הפעולה הבאה
                        await this.router.navigateByUrl(action.route);
                    break;

                case 'setSort': {
                    const value = SORT_VALUES.find(v => v === action.value);
                    if (value) this.historyHandlers?.setSort(value);
                    break;
                }

                case 'setGameFilter': {
                    const gameId = action.gameId ?? null;
                    if (gameId === null || gamesArr.some(g => g.id === gameId))
                        this.historyHandlers?.setGameFilter(gameId);
                    break;
                }

                case 'highlight':
                    if (action.elementId && ELEMENT_IDS.includes(action.elementId))
                        await this.highlight(action.elementId);
                    break;
            }
        }
    }

    private async highlight(id: string) {
        // אחרי ניווט ייתכן שהאלמנט עוד לא צויר, ולכן מנסים כמה פעמים
        let element = document.getElementById(id);
        for (let i = 0; i < 20 && !element; i++) {
            await new Promise(resolve => setTimeout(resolve, 50));
            element = document.getElementById(id);
        }
        if (!element) return;

        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.classList.add('agent-highlight');
        setTimeout(() => element.classList.remove('agent-highlight'), 2500);
    }

    // הודעה ברורה לפי סוג התקלה
    private errorText(e: unknown): string {
        if (e instanceof HttpErrorResponse) {
            if (e.status === 503) return e.error?.reply ?? 'הסוכן לא זמין כרגע';
            if (e.status === 401) return 'צריך להתחבר מחדש';
            if (e.status === 0) return 'אין חיבור לשרת';
        }
        return 'משהו השתבש. אפשר לנסות שוב.';
    }

    private addMessage(role: ChatMessage['role'], text: string) {
        // update: יוצרים מערך חדש, כדי שה-signal יזהה שינוי
        this.messages.update(list => [...list, { role, text }]);
    }
}