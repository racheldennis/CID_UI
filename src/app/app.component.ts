import { Component } from '@angular/core';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrl: './app.component.css',
    standalone: false
})
export class AppComponent {
  title = 'CID';

  // isLoading: boolean = false;

  // constructor(private router: Router) {}

  // ngOnInit() {
  //   this.router.events.subscribe(event => {
  //     if (event instanceof NavigationStart) {
  //       this.isLoading = true;
  //     } else if (event instanceof NavigationEnd) {
  //       this.isLoading = false;
  //     }
  //   });
  // }

}
