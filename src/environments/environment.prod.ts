// This file can be replaced during build by using the `fileReplacements` array 
//in the file angular.json
//
// `ng build --configuration production` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

// Production base api url
export const environment = {
  production: true,
 
  //AMOS- this file should ONLY have a production serverURL
  //The file environment.ts - would have the default DEV / CTRL URLS

  //When you build or serve - use the
  //
  //  --configuration production 
  //
  //attribute to point to the server what you want
  //By Default - without the attribute added in the command - it will go to environment.ts
  
  serverUrl: 'http://pasweb/cml2/coke_apis/CPCH_API/' 

};
