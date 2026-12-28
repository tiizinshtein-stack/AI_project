export interface GameCount {
    //מספר מזהה של השחקן
    userId: number;
    //מזהה המשחק (לפי gamesArr)
    gameId: number;
    //כמה פעמים השחקן הזה נכנס למשחק החדש הזה
    count: number;
}
