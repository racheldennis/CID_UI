import { Component, OnInit, OnDestroy } from '@angular/core';
import { WindowsAuth } from '../windowsAuth.service';
import { Subscription } from 'rxjs';
import { CoalHandlingModel, CoalToCokePlantModel, CoalTreatmentModel } from '../Models/shift-comments.model';
import { ShiftCommentsService } from '../CID_API/shift-comments.service';
import { CoalRunService } from '../CID_API/coal-run.service';
// import { CokePlant3Resolver } from '../coke-plant-3-resolver.service';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { CoalShiftService } from '../CPCH_API/coal-shift.service';
import { CoalRunSupplyService } from '../CPCH_API/coal-run-supply.service';
import { CoalRunSupplyModel } from '../Models/CPCH_API.model';


interface CP3 {
  from: string;
  to: string;
  eventMinutes: number;
  tons: number;
  comment: string;
  deliveredOn: string;
  operator: string;
}

@Component({
  selector: 'app-coke-plant-3',
  templateUrl: './coke-plant-3.component.html',
  styleUrls: ['./coke-plant-3.component.css']
})
export class CokePlant3Component implements OnInit, OnDestroy {
  private subscription!: Subscription;
  operation_hide = true;
  showTemplate1 = true; // Flag to toggle between templates
  currentDate = new Date().toISOString();

  cp3: CP3[] = [];
  displayedColumns: string[] = ['from', 'to', 'eventMinutes', 'tons', 'comment', 'deliveredOn', 'operator'];

  running = {
    minutes: this.cp3.reduce((sum, cp3) => sum + cp3.eventMinutes, 0),
    tons: this.cp3.reduce((sum, cp3) => sum + cp3.tons, 0),
  };

  delay = {
    minutes: 0,
    tons: 0,
  };

  totalMinutes = this.running.minutes + this.delay.minutes;

  footerRows = [
    { from: '', to: 'Running:', eventMinutes: this.running.minutes, tons: this.running.tons, comment: '', deliveredOn: '', operator: ''  },
    { from: '', to: 'Delay:', eventMinutes: this.delay.minutes, tons: this.delay.tons, comment: '', deliveredOn: '', operator: ''  },
    { from: '', to: 'Total Minutes:', eventMinutes: this.totalMinutes, tons: 0, comment: '', deliveredOn: '', operator: ''  }
  ];

  combinedDataSource: any[] = [];
  shiftRptNo!: number | null;
  plantNo!: number;
  tonsPerHr!: number;
  searchTerm!: string;

  constructor(private windowsAuth: WindowsAuth, private shiftCommentsService: ShiftCommentsService, private coalShiftService: CoalShiftService, private router: Router,
    private coalRunService: CoalRunService, 
    private coalRunSupplyService: CoalRunSupplyService
    // private cokePlant3Resolver: CokePlant3Resolver,
    //  private route: ActivatedRoute
     ) { }

  ngOnInit(): void { 
    // // Access query parameter 'q'
    // this.route.queryParams.subscribe((params: Params) => {
    //   this.searchTerm = params['q']; });
    this.subscription = this.windowsAuth.operationHide$.subscribe({
      next: value => {
        this.operation_hide = value;
      },
      error: err => {
        console.error('Error occurred while subscribing to operationHide$: ', err);
      }
    });


    this.coalShiftService.getSelectedShiftRptNo().subscribe(shiftRptNo => {
      this.shiftRptNo = shiftRptNo; // Assuming shiftRptNo is emitted as a string or null
      console.log("CP3 shiftRptNo: ", this.shiftRptNo);
      if (this.shiftRptNo) {
        this.plantNo = 3;
        this.loadCoalRuns();
        // this.getCokePlant3Data();
      }
    });

    // Fetch initial data
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  onTimeChange(event: Event, element: any): void {
    const input = event.target as HTMLInputElement; // Type assertion
    if (input) {
      element.from = input.value; // Update the model with the new value
    }
  }
  

  loadCoalRuns(): void {
    if (this.shiftRptNo !== null){
      this.coalRunSupplyService.getRuns(this.shiftRptNo, this.plantNo).subscribe({
          next: (data: CoalRunSupplyModel[]) => {
            console.log('CP3 data:', data);
            this.cp3 = data.map(item => ({
              from: item.START_TIME_EDT, // Assuming RUN_ST_EST is a timestamp
              to: item.END_TIME_EDT, // Assuming RUN_END_EST is a timestamp
              eventMinutes: +item.EVENT_MIN/* Uncomment and adjust if needed */,
              tons: +item.TONS,
              comment: item.COMNT,
              operator: item.OP_CD,
              deliveredOn: item.UPD_EST
            }));

            console.log('cp3', this.cp3);
  
           // Update running totals
          this.running.minutes = this.cp3.reduce((sum, cp3) => sum + cp3.eventMinutes, 0);
          this.running.tons = this.cp3.reduce((sum, cp3) => sum + cp3.tons, 0);
  
          this.totalMinutes = this.running.minutes + this.delay.minutes;
  
          this.getTonsPerHour();
          this.updateFooterRows();
  
  
          },
          error: error => {
            console.error('Error fetching shift comments:', error);
          },
          complete: () => {
          console.log('Fetch shift comments completed (coalCrew)');
        }
      });
    } else {
      console.warn('shiftRptNo is null. Unable to fetch Scrapper Log.');
      // Optionally handle the case where shiftRptNo is null
    }
    
  }

  // getCokePlant3Data(): void {
  //   if (this.shiftRptNo !== null) {
  //     this.shiftCommentsService.getCoalToCokePlant(this.shiftRptNo, this.plantNo).subscribe({
  //       next: (data: CoalToCokePlantModel[]) => {
  //         console.log('CP3 data:', data);
  //         this.cp3 = data.map(item => ({
  //           from: item.RUN_ST_EST.toLocaleString(), // Assuming RUN_ST_EST is a timestamp
  //           to: item.RUN_END_EST.toLocaleString(), // Assuming RUN_END_EST is a timestamp
  //           eventMinutes: +item.MINUTES/* Uncomment and adjust if needed */,
  //           tons: +item.TONS,
  //           comment: item.COMNT,
  //           operator: item.GEN_USER_NAME,
  //           deliveredOn: item.GEN_EST.toLocaleString()
  //         }));

  //        // Update running totals
  //       this.running.minutes = this.cp3.reduce((sum, cp3) => sum + cp3.eventMinutes, 0);
  //       this.running.tons = this.cp3.reduce((sum, cp3) => sum + cp3.tons, 0);

  //       this.totalMinutes = this.running.minutes + this.delay.minutes;

  //       this.getTonsPerHour();
  //       this.updateFooterRows();


  //       },
  //       error: error => {
  //         console.error('Error fetching shift comments:', error);
  //       },
  //       complete: () => {
  //       console.log('Fetch shift comments completed (coalCrew)');
  //     }
  //   });
  // } else {
  //   console.warn('shiftRptNo is null. Unable to fetch Coal Crew.');
  //   // Optionally handle the case where shiftRptNo is null
  // }
  // }


  getTonsPerHour() {
    if (this.shiftRptNo !== null) { // Check if this.shiftRptNo is not null
      this.shiftCommentsService.getCoalFlowRate(this.shiftRptNo).subscribe({
          next: value => {
            this.tonsPerHr = value;
            console.log('Tons per hour: ', this.tonsPerHr);          
          },
          error: err => {
            console.error('Error occurred while subscribing to operationHide$: ', err);
          }
        });
      }
    }


    updateFooterRows() {
      this.footerRows = [
        { from: '', to: 'Running:', eventMinutes: this.running.minutes, tons: this.running.tons, comment: '', deliveredOn: '', operator: '' },
        { from: '', to: 'Delay:', eventMinutes: this.delay.minutes, tons: this.delay.tons, comment: '', deliveredOn: '', operator: '' },
        { from: '', to: 'Total Minutes:', eventMinutes: this.totalMinutes, tons: this.running.tons, comment: '', deliveredOn: '', operator: '' }
      ];
      this.combinedDataSource = [...this.cp3, ...this.footerRows];
      console.log("Combined CP3 Data: ", this.combinedDataSource );
      
    }
  

  toggleTemplate() {
    this.showTemplate1 = !this.showTemplate1;
  }

}
