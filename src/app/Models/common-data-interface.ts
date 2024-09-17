//rden 05-23-2024 (For ActiveDirectory)

export interface Shifts {
    SHIFT_ST_EST: Date;
    SHIFT_ST_EDT: Date;
}

export interface User {
    username: string;
    password: string;
    token?: string;
}

export interface WarningData {
    title: string;
    message: string;
}