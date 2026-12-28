
export interface Win {
    //מזהה המשחק
    gameId: number
    //מספר המשחק של השחקן הזה (עולה בכל כניסה למשחק חדש)
    gameNumber: number
    //מספר מזהה לניצחון
    id: number; 
    //מספר מזהה של השחקן
    userId: number; // 
    //כמות הנקודות שהשיג
    points: number; //
    //זמן המשחק
    timeTaken: number; //
    //הרמה של המשחק
    level: number; // 
    //תאריך הניצחון
    playedAt: string; //
}
