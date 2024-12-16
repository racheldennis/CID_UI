import { APP_INITIALIZER, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HTTP_INTERCEPTORS, HttpClientModule, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { RouterModule, Routes, CanActivateFn, Router} from '@angular/router';
import { MaterialModule } from './material-module';

import { AppComponent } from './app.component';

import { AppRoutingModule } from './app-routing.module';
import { BaseApiUrl } from './base-api-url';
import { HttpInterceptorService } from './http-interceptor.service';
import { HeaderComponent } from './header/header.component';
import { ShiftsComponent } from './shifts/shifts.component';
import { MainComponent } from './main/main.component';
import { ScraperLogComponent } from './scraper-log/scraper-log.component';
import { CokePlant2Component } from './coke-plant-2/coke-plant-2.component';
import { CokePlant3Component } from './coke-plant-3/coke-plant-3.component';
import { CoalKpisComponent } from './coal-kpis/coal-kpis.component';
import { BlendChangeComponent } from './blend-change/blend-change.component';

import { MatTabsModule } from '@angular/material/tabs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatFooterCell, MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInput, MatInputModule } from '@angular/material/input';
import { MatMenuTrigger } from '@angular/material/menu';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBar, MatProgressBarModule} from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FooterComponent } from './footer/footer.component';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE, MatNativeDateModule } from '@angular/material/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { NgxMatDatetimePickerModule, NgxMatDatetimepicker, NgxMatNativeDateModule, NgxMatTimepickerModule } from '@angular-material-components/datetime-picker';
import { MatDatepickerInput, MatDatepickerModule, MatDatepickerToggle } from '@angular/material/datepicker';
import { MatMomentDateModule } from '@angular/material-moment-adapter';
import { NgxMatMomentModule } from '@angular-material-components/moment-adapter';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from './services/CPCH_API/auth.service';
import { ConfirmationDialogComponent } from './confirmation-dialog/confirmation-dialog.component';
import { redirectOnRefresh } from '../app-initializer';
import { MomentDateAdapter } from '@angular/material-moment-adapter';
import * as _moment from 'moment';
import { LoggerModule, NgxLoggerLevel } from 'ngx-logger';


// const moment = _moment;

// export const MY_FORMATS = {
//     parse: {
//       dateInput: 'LT', // 'LT' is a Moment.js format for time with AM/PM
//     },
//     display: {
//       dateInput: 'LT',
//       monthYearLabel: 'YYYY',
//       dateA11yLabel: 'LL',
//       monthYearA11yLabel: 'YYYY',
//     },
//   };

@NgModule({ declarations: [
        AppComponent,
        HeaderComponent,
        ShiftsComponent,
        MainComponent,
        ScraperLogComponent,
        CokePlant2Component,
        CokePlant3Component,
        CoalKpisComponent,
        BlendChangeComponent,
        FooterComponent,
        ConfirmationDialogComponent
    ],
    bootstrap: [AppComponent], imports: [BrowserModule,
        BrowserAnimationsModule,
        CommonModule,
        MatTabsModule,
        AppRoutingModule,
        MatIconModule,
        MatToolbarModule,
        MatTabsModule,
        MatToolbarModule,
        MatTooltipModule,
        MatTableModule,
        MatButtonModule,
        MatCardModule,
        MatDialogModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        MatMenuTrigger,
        MatMenuModule,
        RouterModule,
        MatProgressBarModule,
        MatProgressSpinnerModule,
        MaterialModule,
        MatNativeDateModule,
        FormsModule,
        MatMomentDateModule,
        MatCheckboxModule,
        NgxMatDatetimePickerModule,
        NgxMatNativeDateModule,
        MatDatepickerModule,
        NgxMatTimepickerModule,
        NgxMatNativeDateModule,
        MatDatepickerInput,
        MatDatepickerToggle,
        MatMomentDateModule,
        ReactiveFormsModule,
        NgxMatMomentModule,
        MatInputModule,
        CommonModule,
        MatNativeDateModule,
        NgxMatDatetimePickerModule,
        MatPaginatorModule,
        MatSortModule,
        HttpClientModule,
        // LoggerModule.forRoot({
        //   level: NgxLoggerLevel.DEBUG, 
        //   serverLoggingUrl: '/api/logs',
        //   disableConsoleLogging: false,
        // }),
      ], providers: [
        BaseApiUrl,
        AuthService,
        ShiftsComponent,
        { provide: HTTP_INTERCEPTORS, useClass: HttpInterceptorService, multi: true },
        {
            provide: APP_INITIALIZER,
            useFactory: redirectOnRefresh,
            deps: [Router],
            multi: true
        },
        {
            provide: DateAdapter,
            useClass: MomentDateAdapter,
            deps: [MAT_DATE_LOCALE],
          },
          // { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
        
        provideHttpClient(withInterceptorsFromDi())
    ] })
export class AppModule { }
