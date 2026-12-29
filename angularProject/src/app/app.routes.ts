import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { ComingSoon } from './components/coming-soon/coming-soon';
import { NotFound } from './components/not-found/not-found';
import { Login } from './components/login/login';
import { Register } from './components/register/register';
import { Profile } from './components/profile/profile';
import { HistoryGames } from './components/history/history';
import { MyRecords } from './components/my-records/my-records';
import { AiUsage } from './components/ai-usage/ai-usage';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
    // נתיבים פתוחים: התחברות והרשמה בלבד
    { path: 'login', component: Login },
    { path: 'register', component: Register },

    // כל שאר האתר מוגן: נתיב-אב בלי כתובת, שהגארד שלו חל על כל הנתיבים שבתוכו
    {
        path: '',
        canActivate: [authGuard],
        children: [
            { path: '', redirectTo: 'home', pathMatch: 'full' },
            {
                // coming-soon הוא route-בן של home: הוא מוצג כשכבה מעל דף הבית (router-outlet בתוך Home)
                path: 'home',
                component: Home,
                children: [{ path: 'coming-soon', component: ComingSoon }],
            },
            { path: 'profile', component: Profile },
            { path: 'history-games', component: HistoryGames },
            { path: 'my-records', component: MyRecords },
            { path: 'ai-usage', component: AiUsage },
            {
                path: 'memory-game',
                loadChildren: () =>
                    import('./memoryGame/memory.routes').then((m) => m.MEMORY_ROUTES),
            },
            { path: '**', component: NotFound },
        ],
    },
];
