import { GameCount } from "./game-count.model";

export interface User {
    firstName: string;
    lastName: string;
    username: string;
    phoneNumber: string;
    email: string;
    idNumber: string;
    gamesCounter: GameCount[];
}
