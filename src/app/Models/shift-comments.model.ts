
export interface CoalCrewModel {
TURN_NO: string,
JOB_CD: string,
EMPL_NO: string,
WORK_HRS: string,
GEN_USER_NAME: string,
GEN_EST: string
}

export interface CoalHandlingModel {
TURN_NO: string,
TURN_EST: string,
SHIFT_CD: string,
TURN_COMNT: string,
GEN_USER_NAME: string,
GEN_EST: string
}

export interface CoalToCokePlantModel {
TURN_NO: string,
RUN_ST_EST: string,
RUN_END_EST: string,
MINUTES: string,
TONS: string,
COMNT: string,
GEN_USER_NAME: string,
GEN_EST: string
}

export interface CoalTreatmentModel {
TURN_NO: string,
CHECK_EST: string,
OIL_FLW_RATE: string,
WATER_OPEN_RATE: string,
BULK_DENS: string,
MOISTURE_PCT: string
}

export interface ScrapperLogModel {
TURN_NO: string,
SHORT_DESC: string,
LOAD_EST: string,
EQUIP_CD: string,
GEN_EST: string,
GEN_USER_NAME: string
}



