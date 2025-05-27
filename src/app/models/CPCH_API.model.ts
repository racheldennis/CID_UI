export interface CoalTypesModel {
  COAL_TYPE_CD: string,
  SAMP_TYPE_CD: string,
  SHORT_DESC: string,
  LONG_DESC: string,
  ACTV_FLG: string,
  GEN_EST: string
}

export interface CoalsModel {
  SAMP_TYPE_CD: string,
  SHORT_DESC: string,
}

export interface CoalBlendsModel   {
  BLEND_ID: string,
  PREVIOUS_BLEND_ID: string,
  COKE_PLANT_NO: string,
  COAL_A_PCT: string,
  COAL_B_PCT: string,
  COAL_C_PCT: string,
  COAL_D_PCT: string,
  COAL_A_TYPE_CD: string,
  COAL_B_TYPE_CD: string,
  COAL_C_TYPE_CD: string,
  COAL_D_TYPE_CD: string,
  COMNT: string,
  CHANGE_EDT: string,
  CHANGE_EST: string,
  CHANGE_USR_CD: string
}

export interface CoalBulkMoistModel {
  INPUT_EST: string,
  INPUT_EDT: string,
  COKE_PLANT_NO: string,
  BULK_DENS_PCT: string,
  MOIST_PCT: string,
  COMNT: string,
  GEN_USER_CD: string,
  EMPL_NAME: string,
  H2O_FLG: string,
  OIL_FLW: string,
  COAL_DESC: string
}

export interface CoalEquipNamesModel {
  COAL_EQUIP_CD: string,
  COAL_EQUIP_NAME: string
}

export interface CoalRunSummaryModel {
  OP_CD: string,
  TOTAL_TONS: string,
  TOTAL_MINUTES: string
}

export interface CoalRunSupplyModel {
  SHIFT_RPT_NO: string,
  OP_CD: string,
  START_TIME_EDT: string,
  END_TIME_EDT: string,
  START_TIME_EST: string,
  END_TIME_EST: string,
  UPD_EST: string,
  UPD_EDT: string,
  EMPL_NO: string,
  EVENT_MIN: string,
  TONS: string,
  COMNT: string,
  SEQ_ID: string,
  GEN_EST: string
}

export interface CoalScraprLogModel {
  SCRAPR_LOG_ID: string,
  SHIFT_RPT_NO: string,
  COAL_CD: string,
  COAL_NAME: string,
  LOAD_EDT: string,
  EQUIP_CD: string,
  CHG_USR_CD: string
}

export interface CoalShiftModel{
  CREW_CD: string,
  EDIT_LOCK_FLG: string,
  GEN_EST: string,
  GEN_MACHINE_CD: string,
  GEN_USER_CD: string,
  IP_ADDR: string,
  RPT_DATE_EST: string,
  RPT_DATE_EDT: string,
  RPT_TYPE_CD: string,
  SHIFT_CD: string,
  SHIFT_RPT_NO: string,
  UPD_EST: string,
  UPD_MACHINE_CD: string,
  UPD_USER_CD: string,
  HEALTH_SAFETY_COMNT: string,
  SHIFT_COMNT: string,
  HAMMER_MILL_CHUTE_CLEAN_FLG: string,
  HAMMER_MILL_CHUTE_CLEAN_CMNTS: string,
  PANT_LEG_CHUTE_CLEAN_FLG: string,
  PANT_LEG_CHUTE_CLEAN_COMNTS: string,
  BUILD_UP_COND_CD: string,
  HAMMER_MILL_COMNTS: string,
  VAC_TRUCK_FLG: string,
  AREAS_COMNTS: string,
  BUILD_UP_COND_COMNTS: string,
  RUBBER_SIDE_ADJ_FLG: string,
  RUBBER_SIDE_ADJ_COMNT: string,
  OP_EMPL_NO: string,
  COMPL_FLG: string,
  COMPL_CMNT: string
}

export interface CoalShiftComplModel {
  COMPL_FLG: string,
  COMPL_CMNT: string
}

export interface CoalShiftCrewModel {
  SHIFT_RPT_NO: string,
  EMPL_NO: string,
  HRS_CNT: string,
  POS_FLG: string
}

export interface CoalUsageModel {
  COAL_USAGE_ID: string,
  SHIFT_RPT_NO: string,
  COAL_NAME: string,
  CP2_BLEND_PCT: string,
  CP3_BLEND_PCT: string,
  CP2_BLEND_ID: string,
  CP3_BLEND_ID: string,
  SCRPR_LOAD_CNT: string,
  BIN_ID: string,
  COAL_FLW_DESC: string,
  COMNT: string
}

export interface EmplModel {
  EMPL_NO: string,
  EMPL_NAME: string,
  DEPT_CD: string,
  DEPT_NAME: string,
  DEPT_TEL_EXT_NO: string,
  EMPL_TYPE_CD: string,
  EMPL_STATUS: string,
  FIRST_NAME: string,
  MID_INIT_NAME: string,
  LAST_NAME: string,
  NICK_NAME: string,
  NOVL_IDENT_NAME: string,
  EMPL_FULL_NAME: string,
  EMPL_SEL_NAME: string,
  FOREMAN_EMPL_NO: string,
  INTERNET_ADDR_NAME: string,
  TERMNT_DATE: string,
  LOGIN_IDENT_NAME: string,
  SUPERVISOR_ID: string,
  SUPERVISOR_NAME: string,
  SAP_EMPL_SUB_GRP: string,
  SAP_EMPL_SUB_GRP_DESC: string,
  SAP_ORG_UNIT: string,
  SAP_ORG_UNIT_SHORT_DESC: string
}

export interface MaintDataModel {
  ReportDate: string,
  CmmsNo: string,
  Description: string,
  Comments: string
}

// export interface ActiveDirectorySecurityModel { // see gregs email
//   username: string;
//   email: string;
//   displayname: string;
//   groups: ActiveDirectoryGroupsModel[];
// }
// export interface ActiveDirectoryGroupsModel { // see gregs email
//   groupName: string;
//   isInGroup: boolean;
// }



// export interface TurnCoalHandlingDataModel {
//   TURN_NO: string,
//   TURN_EST: string,
//   GATE_WDT: string,
//   HAMMER_MILL_DIR_CD: string,
//   OIL_IN_TANK_VOL: string,
//   STRETFORD_VOL: string,
//   DELUGE_SYS_AIR_PRESS: string,
//   DRY_SYS_AIR_PRESS: string,
//   H2O_PRESS: string,
//   BREEZE_INTGRT_READING: string,
//   TURN_COMNT: string,
//   NORTH_BEARING_TEMP: string,
//   SOUTH_BEARING_TEMP: string,
//   SHIFT_CD: string,
//   GEN_EST: string,
//   GEN_USER_NAME: string,
//   SCRAPER_COMNT: string,
//   DEPT_CD: string
// }
