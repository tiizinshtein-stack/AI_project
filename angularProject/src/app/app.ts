import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './core/components/header/header';
import { Footer } from './core/components/footer/footer';
import { AgentChat } from './components/agent-chat/agent-chat';

@Component({
  imports: [RouterOutlet, Header, Footer, AgentChat],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('memoryGameProject');
}
