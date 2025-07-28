// This file can be replaced during build by using the `fileReplacements` array 
//in the file angular.json
//
// `ng build --configuration production` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

// Local base api URL
export const environment = {
  production: false,

  //SELECT ONE OF THESE DEV/CTRL ENVIRONMENTS
  //YOU DO NOT NEED TO ADD ANY ATTRIBUTE FOR NG BUILD ro NG SERVE
  //ANGULAR WILL DEFAULT TO THIS FILE

  // serverUrl: 'https://localhost:7033/'
  serverUrl: 'http://passtg/cml2/coke_apis/CPCH_API/' 
  // serverUrl: 'http://pasweb/cml2/coke_apis/CPCH_API/' 
};


