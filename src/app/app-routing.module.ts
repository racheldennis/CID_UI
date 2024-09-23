import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ShiftsComponent } from './shifts/shifts.component';
import { MainComponent } from './main/main.component';
import { ScraperLogComponent } from './scraper-log/scraper-log.component';
import { CokePlant2Component } from './coke-plant-2/coke-plant-2.component';
import { CokePlant3Component } from './coke-plant-3/coke-plant-3.component';
import { CoalKpisComponent } from './coal-kpis/coal-kpis.component';
import { BlendChangeComponent } from './blend-change/blend-change.component';
import { externalUrlGuard } from '../guards/external-url.guard';
// import { CokePlant2Resolver } from './coke-plant-2-resolver.service';
import { selectedGuard } from '../guards/selected.guard';

const routes: Routes = [
  { path: 'shifts', component: ShiftsComponent},
  { path: 'main', component: MainComponent},
  // { path: 'main', component: MainComponent, resolve: { cokePlant2Data: CokePlant2Resolver}, canActivate: [selectedGuard]  },
  // { path: 'coke-plant-2', component: CokePlant2Component, resolve: { cokePlant2Data: CokePlant2Resolver }, canActivate: [selectedGuard]  },
  // { path: 'coke-plant-3', component: CokePlant3Component, resolve: { cokePlant3Data: CokePlant3Resolver }, canActivate: [selectedGuard]  },
  { path: 'scraper-log', component: ScraperLogComponent},
  { path: 'coke-plant-2', component: CokePlant2Component},
  { path: 'coke-plant-3', component: CokePlant3Component},
  { path: 'coal-kpis', component: CoalKpisComponent},
  { path: 'blend-change', component: BlendChangeComponent},
  // { path: '', redirectTo: '/main', pathMatch: 'full', canActivate: [selectedGuard]  }, // Default route
  { path: '', redirectTo: '/shifts', pathMatch: 'full'}, // Default route
  // { path: '', component: MainComponent, pathMatch: 'full', canActivate: [selectedGuard]  },
  { path: '**', redirectTo: '/shifts' } // Redirect all other routes to 'shifts' (or handle 404 appropriately)

];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
