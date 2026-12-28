import { Routes } from "@angular/router";
import { MemorySetup } from "./components/memory-setup/memory-setup";
import { MemoryBoard } from "./components/memory-board/memory-board";
import { MemoryWinPage } from "./components/memory-win/memory-win";

export const MEMORY_ROUTES: Routes = [
    {path: 'setup', component: MemorySetup},
    {path: 'play/:level', component: MemoryBoard},
    {path: 'win', component: MemoryWinPage},
];