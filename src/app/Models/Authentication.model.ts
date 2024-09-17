//rden 05-23-2024 (model for ActiveDirectory)

export interface ActiveDirectorySecurityModel { // see gregs email
    username: string;
    email: string;
    displayname: string;
    groups: ActiveDirectoryGroupsModel[];
  }
export interface ActiveDirectoryGroupsModel { // see gregs email
    groupName: string;
    isInGroup: boolean;
  }
