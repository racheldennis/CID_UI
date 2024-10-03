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
  
  // serverUrl: 'http://dof-pavmfinweb/Launch/LaunchAPI/api/'     //Prod
  serverUrl: 'http://pasweb/cml2/coke_apis/CPCH_API/' 

  
  //AMOS-Aug 15,2022
  //In order for the API to work on one server the UI on another
  //I need to convert te API from .net framework to .net core
  //until that time - I need to put both on the same server
  //to prevent cross-domain API calls which affects CORS.

  //AMOS-May 17,2022 - add a direct link to this site to test API
  //JIRA: PACAS-2070 ( Launch - Migrate UI/API)
  //serverUrl: 'http://dofpavmwebctrl/Launch/LaunchAPI/api/' 
  //serverUrl: 'http://dofpavmwebdev/Launch/LaunchAPI/api/' 
  //serverUrl: 'http://DOFPRDPAAPISRV1/LaunchAPI/api/'     //Prod
   //serverUrl: 'http://dof-pavmfinweb4/LaunchCore/LaunchAPICore/api/'     //Prod
  //serverUrl: 'http://dof-pavmfinweb3/LaunchAPI/api/'     //Prod
  //serverUrl: 'http://dof-pavmfinweb4/LaunchAPI/api/'     //Prod

};
