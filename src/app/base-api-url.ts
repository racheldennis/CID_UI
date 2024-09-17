import { Injectable } from '@angular/core';
import { environment } from '../environments/environment';

// Base Api Declared using envireonment variable
@Injectable()
export class BaseApiUrl {
    BaseApi = environment.serverUrl;
}
