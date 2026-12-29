// החוזה המשותף בין Python, C# ו-Angular
export interface AgentAction {
    type: 'navigate' | 'setSort' | 'setGameFilter' | 'highlight';
    route?: string | null;
    value?: 'highest' | 'lowest' | 'newest' | 'oldest' | null;
    gameId?: number | null;       // ב-setGameFilter הערך null פירושו כל המשחקים
    elementId?: string | null;
}

export interface GoalSuggestion {
    gameId: number;
    level: 1 | 2 | 3;
    targetPoints: number;
    text: string;
}

// יעד שמור, כפי שהשרת מחזיר
export interface Goal extends GoalSuggestion {
    id: number;
    userId: number;
    createdAt: string;
}

export interface AgentResponse {
    reply: string;
    status: 'done' | 'needs_confirmation' | 'cancelled' | 'limit_exceeded' | 'error';
    actions?: AgentAction[];      // בתשובת 503 משרת C# אין את השדות האלה
    workflowId?: string | null;
    goal?: GoalSuggestion | null;
}

export interface ChatMessage {
    role: 'user' | 'agent';
    text: string;
}