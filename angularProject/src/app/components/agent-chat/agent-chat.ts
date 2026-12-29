import { afterRenderEffect, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { gamesArr } from '../../core/data/games';
import { Agent } from '../../core/services/agent';
import { Auth } from '../../core/services/auth';

/** חלון הצ'אט הצדדי עם הסוכן. */
@Component({
  selector: 'app-agent-chat',
  styleUrl: './agent-chat.css',
  templateUrl: './agent-chat.html',
})
export class AgentChat {
  protected agent = inject(Agent);
  protected auth = inject(Auth);

  protected text = signal('');              // מה שמוקלד בשדה ההודעה
  protected feedback = signal('');          // מה שמוקלד בשדה "יעד אחר"
  protected showFeedback = signal(false);

  private list = viewChild<ElementRef<HTMLElement>>('list');

  constructor() {
    // אחרי כל ציור: גוללים להודעה האחרונה
    afterRenderEffect(() => {
      this.agent.messages();
      this.agent.loading();
      this.agent.pending();
      const element = this.list()?.nativeElement;
      if (element) element.scrollTop = element.scrollHeight;
    });
  }

  protected gameTitle(gameId: number): string {
    return gamesArr.find((g) => g.id === gameId)?.title ?? '';
  }

  send() {
    const text = this.text().trim();
    if (!text || this.agent.loading()) return;   // שליחה ריקה או בזמן טעינה
    this.text.set('');
    this.closeFeedback();
    this.agent.sendMessage(text);
  }

  approve() {
    if (this.agent.loading()) return;
    this.closeFeedback();
    this.agent.answerApproval(true);
  }

  askForAnother(feedback: string) {
    const text = feedback.trim();
    if (!text || this.agent.loading()) return;
    this.closeFeedback();
    this.agent.answerApproval(false, text);
  }

  cancel() {
    if (this.agent.loading()) return;
    this.closeFeedback();
    this.agent.answerApproval(false);            // בלי משוב = ביטול
  }

  toggle() {
    this.agent.isOpen.update((open) => !open);
  }

  private closeFeedback() {
    this.showFeedback.set(false);
    this.feedback.set('');
  }
}
