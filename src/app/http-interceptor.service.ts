import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';


@Injectable()
export class HttpInterceptorService implements HttpInterceptor {
  constructor() {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // This sends the logged in Windows credentials to the API
    req = req.clone({
      withCredentials: true
    });
    //console.log('HttpRequest:', req);
    return next.handle(req);
  }
}
