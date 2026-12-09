export interface dataType {
    mw: number | string;
    A?: number | string;
    a?: number | string;
    V?: number | string;
    v?: number | string;
    mvar?: number | string;
    mx?: number | string;
    pf?: number | string;
    f?: number | string;
}

export interface sectionType {
    id: string;
    data: dataType;
}

export interface processingStationType {
    id: string;
    t: string;
    sections: rawSectionType[];
}

export interface stationType {
    id: string;
    t: string;
    sections: sectionType[]
}

export interface rawSectionType {
    id: string;
    td?: dataType;
    pd?: dataType;
    gd?: dataType;
}

export interface rawStationType {
    id: string;
    t?: string;
    time?: string;
    units?: rawSectionType[];
    lines?: rawSectionType[];
}

export interface powerDropType {
    drop: number;
    status: boolean;
    percentage: number;
}

export interface powerValObjType {
    pwr: string;
    status: boolean;
}

export interface mvarValObjType extends powerValObjType {}

export interface voltageValObjType {
    value: number;
    status: powerValObjType['status'];
}

export interface singleStoreValsType {
    power: powerValObjType;
    mvar: mvarValObjType;
    voltage: voltageValObjType;
    t: string;
}

export interface saveDropData {
    powerStationId: string;
    load: number;
    previousLoad: number;
    referenceLoad: number;
    timeOfDrop: Date;
    calType: string;
}

export interface acknowledgeStationData {
    identifier: string;
    acknowledgedAt: Date;
}

export interface powerStationData {
    id: number;
    name: string;
    identifier: string;
}

export interface loadDropData {
    id: number;
    station: powerStationData;
    load: number;
    previousLoad: number;
    referenceLoad: number;
    timeOfDrop: Date;
    calculationType: string;
    acknowledgedAt: Date;
    prevLoadPercentage: string;
    refLoadPercentage: string;
}

export interface PowerStation {
    id: number;
    identifier: string;
    name: string;
}