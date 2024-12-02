import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ShiftsComponent } from './shifts/shifts.component';
import { MainComponent } from './main/main.component';
import { ScraperLogComponent } from './scraper-log/scraper-log.component';
import { CokePlant2Component } from './coke-plant-2/coke-plant-2.component';
import { CokePlant3Component } from './coke-plant-3/coke-plant-3.component';
import { CoalKpisComponent } from './coal-kpis/coal-kpis.component';
import { BlendChangeComponent } from './blend-change/blend-change.component';

const routes: Routes = [
  { path: 'shifts', component: ShiftsComponent},
  { path: 'main', component: MainComponent},
  { path: 'scraper-log', component: ScraperLogComponent},
  { path: 'coke-plant-2', component: CokePlant2Component},
  { path: 'coke-plant-3', component: CokePlant3Component},
  { path: 'coal-kpis', component: CoalKpisComponent},
  { path: 'blend-change', component: BlendChangeComponent},
  { path: '', redirectTo: '/shifts', pathMatch: 'full'}, // Default route
  { path: '**', redirectTo: '/shifts' } // Redirect all other routes to 'shifts' (or handle 404 appropriately)

];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
