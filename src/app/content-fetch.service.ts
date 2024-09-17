// src/app/services/content-fetch.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ContentFetchService {
  constructor(private http: HttpClient) {}

  fetchContent(url: string): Observable<string> {
    return this.http.get(url, { responseType: 'text' });
  }
}
