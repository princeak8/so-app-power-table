import { 
    type dataType, 
    type sectionType, 
    type stationType, 
    type powerValObjType, 
    type mvarValObjType, 
    type voltageValObjType, 
    type singleStoreValsType,
    type processingStationType,
    type rawSectionType, 
    type rawStationType
        } from "@/types/index";
import {afamIVStore} from "@/stores/afamIVStore";
import { afamVStore } from "./stores/afamVStore";
import { stationId } from '@/enums';
import stores from "./stores";
import { settings } from '@/enums';
import { inStorage, putInStorage, storage } from '@/localStorage';

export const initializeStation = (name: string): stationType => {
    return {
        id: name,
        t: "11:50:2",
        sections: [
          {
            id: "",
            data: {
              mw: '',
              A: '',
              V: '',
              mvar: ''
            }
          },
        ]
      }
}

// const round = (num:number, places:number) => {
//         return Math.round(num + "e+" + places)  + "e-" + places);
//         return +(Math.round(num + "e+2")  + "e-2");
//     }
// }

export const getPower = (sections: sectionType[], absolute=false): powerValObjType => {
    let pwr = 0;
    let status = false;
    sections.forEach((section) => {
        let mw = parseFloat(section.data.mw.toString());
        if(!Number.isNaN(mw)) {
            status = true;
            if(absolute) {
                mw = (mw < 0) ? (mw * -1) : mw;
                pwr += mw;
            }else{
                pwr += mw;
            }
        }
    });
    return {pwr: pwr.toFixed(2), status};
}

export const getZungeruPower = (sections: sectionType[]): powerValObjType => {
    let pwr = 0;
    let status = false;
    sections.forEach((section) => {
        let ampVal = (section?.data?.A) ? section.data.A : section.data.a;
        let A = (ampVal) ? parseFloat(ampVal.toString()) : 0;


        let voltageVal = (section?.data?.V) ? section.data.V : section.data.v;
        let v = (voltageVal) ? parseFloat(voltageVal.toString()) : 0;
        if(!Number.isNaN(A) && !Number.isNaN(v)) {
            // console.log('A:'+A + 'V', V);
            status = true;
            let mw = (Math.sqrt(3) * (A*v))/1000;
            pwr += mw;
        }
    });
    return {pwr: pwr.toFixed(2), status};
}

export const getMvar = (sections: sectionType[], absolute=false): mvarValObjType => {
    let pwr = 0;
    let status = false;
    sections.forEach((section) => {
        let val = (section?.data?.mvar) ? section.data.mvar : section.data.mx;
        let mx = (val) ? parseFloat(val.toString()) : 0;
        if(!Number.isNaN(mx)) {
            status = true;
            if(absolute) {
                mx = (mx < 0) ? (mx * -1) : mx;
                pwr += mx;
            }else{
                pwr += mx;
            }
        }
    });
    return {pwr: pwr.toFixed(2), status};
}

export const getVoltage = (sections: sectionType[]): voltageValObjType => {
    let status = false;
    let voltage = 0;
    sections.forEach((section) => {
        let val = (section?.data?.V) ? section.data.V : section.data.v;
        let v = (val) ? parseFloat(val.toString()) : 0;
        if(!Number.isNaN(v)) {
            status = true;
            voltage = (v > voltage) ? v : voltage
        }
    });
    // console.log('section', maxVoltageSection.data);
    return {value: parseInt(voltage.toString()), status}
}

//merge vals from different stores to become vals for a single store
export const mergeVals = (...vals: singleStoreValsType[]) => {
    let newVals: [any];
    let totalPower = {pwr: '0', status: false};
    let totalMvar = {pwr: '0', status: false};
    let totalVoltage = {value: 0, status: false};
    let time = '';
    if(vals.length > 0) {
        vals.forEach((storeVals) => {
            // console.log('stroe values', storeVals);
            let {power, mvar, voltage, t} = storeVals;
            if(power != undefined) {
                if(power.status) {
                    let totalMw = parseFloat(totalPower.pwr);
                    totalMw += parseFloat(power.pwr);
                    totalPower.pwr = totalMw.toFixed(2);
                }
                if(power.status) totalPower.status = true;
            }

            if(mvar != undefined) {
                if(mvar.status) {
                    let totalMx = parseFloat(totalMvar.pwr);
                    totalMx += parseFloat(mvar.pwr);
                    totalMvar.pwr = totalMx.toFixed(2);
                }
                if(mvar.status) totalMvar.status = true;
            }

            if(voltage != undefined) {
                if(voltage.status) if(totalVoltage.value < voltage.value) totalVoltage.value = voltage.value;
                if(voltage.status) totalVoltage.status = true;
            }
            if(time == '' && t) time = t;
        })
    }
    return {power: totalPower, mvar: totalMvar, voltage: totalVoltage, t: time};
}

// ignore power drop alerts, the station will stop being alerted on power drop
export const ignore = (storeId: string) => {
    putInStorage('ignore-'+storeId, '1');
}

//lift ignore tag from a station, so it starts alerting power drops again
export const lift = (storeId: string) => {
    putInStorage('ignore-'+storeId, '0');
}

//use max_load_drop_threshold, which is a percentage, to get the percentage threshold from the target
// the target is the value that will serve as a reference from which power drop percentage is calculated
// the target can either be gottrn from sampled incoming data or from a set value in sqlite
export const checkPowerDrop = (target: number, power: number, prevPower: number, storeId: string = '') => {
    // if((!inStorage('ignore-'+storeId) || storage('ignore-'+storeId) != '1') && target > 0) {
    if(target > 0) {
        let maxThreshold = (localStorage.getItem(settings.LoadDrop) == null) ?
                            import.meta.env.VITE_MAX_LOAD_DROP_THRESHOLD : localStorage.getItem(settings.LoadDrop)
        let maxLoadDrop = (localStorage.getItem(settings.MaxLoadDrop) == null) ?
                            import.meta.env.VITE_MAX_LOAD_DROP : localStorage.getItem(settings.MaxLoadDrop)
        const dropTarget = (maxThreshold/100) * target;
        const diff = target - power;
        const drop = prevPower - power;
        // console.log(`${storeId}: `, drop);
        if((diff > dropTarget) || drop >= maxLoadDrop) {
            const percentage = (diff/target) * 100;
            return {drop: diff, percentage, status: true};
        }
    }
    return null;
}

export const checkPowerDrop1 = (incomingSections: sectionType[], currentSections: sectionType[]) => {
    let newTotal = incomingSections.reduce((total, next) => total + parseFloat(next.data.mw.toString()), 0);
    let currTotal = currentSections.reduce((total, next) => total + parseFloat(next.data.mw.toString()), 0);
    let diff = currTotal - newTotal;
    // console.log('diff:', diff);
    if(diff > import.meta.env.VITE_MAX_LOAD_DROP_THRESHOLD){
        return {drop: diff, status: true};
    }
    return null;
    // console.log(powerDrop.value);
}

// const stores = {
//     [stationId.AfamIV] : afamIVStore(),
//     [stationId.AfamV] : afamVStore()
// };

// export const monitorConnection = () => {
//     stores.forEach((store) => {
//         store.prototype.
//     })
// }

export const stationStore = (id: any) => {
    let AllStores = stores();
    return AllStores[id as keyof typeof AllStores];
}

export const normalizeStationPayload = (data: any): stationType => {
    const rawItems = Array.isArray(data?.sections)
        ? data.sections
        : Array.isArray(data?.units)
          ? data.units
          : Array.isArray(data?.lines)
            ? data.lines
            : [];

    const sections: sectionType[] = rawItems.map((item: any) => ({
        id: item.id,
        data: item.data || item.pd || item.td || item.gd || {},
    }));

    const t = data?.t ?? data?.time ?? '';
    return { ...data, t, sections };
};

export const formatStreamedData = (rawData: rawStationType): stationType | null => {
    let formattedSectionData = formatSections(rawData);

    let formattedInnerData = (formattedSectionData != null ) ? formatAllInnerData(formattedSectionData.sections) : null;
    // let formattedInnerData = (formattedSectionData != null) ? formatAllInnerData(formattedSectionData) : null
    if(formattedSectionData != null && formattedInnerData != null) {
      return {...formattedSectionData, sections: formattedInnerData};
    }
    return null;
}

//convert units and lines to sections
export const formatSections = (rawStationData: rawStationType): processingStationType | null => {
  const t = rawStationData.t ?? rawStationData.time ?? '';
  let sectionData:rawSectionType[];
  if(rawStationData.units) {
     sectionData = [...rawStationData.units];
    //  delete rawStationData.units;
     return {...rawStationData, t, sections: sectionData};
  }
  if(rawStationData.lines) {
    sectionData = [...rawStationData.lines];
    //  delete rawStationData.lines;
    return {...rawStationData, t, sections: sectionData};
  }
  return null;
}


// loop through all the lines/units and format the data
export const formatAllInnerData = (rawSectionData: rawSectionType[]): sectionType[] => {
    let result: sectionType[] = [];
    rawSectionData.forEach((rawSection: rawSectionType) => {
      let formattedSection = formatInnerData(rawSection);
      if(formattedSection != null) result.push(formattedSection);
    })
    return result;
}

// convert td or pd to data
export const formatInnerData = (rawSectionData: rawSectionType): sectionType | null => {
    let dt: dataType;
    if(rawSectionData.td) {
      dt = {...rawSectionData.td};
      // delete rawSectionData.td;
      return {...rawSectionData, data: dt};
    }
    if(rawSectionData.pd) {
      dt = {...rawSectionData.pd};
      // delete rawSectionData.pd;
      return {...rawSectionData, data: dt};
    }
    if(rawSectionData.gd) {
      dt = {...rawSectionData.gd};
      // delete rawSectionData.gd;
      return {...rawSectionData, data: dt};
    }
    return null;
}

export const currentTime = () => {
    return Math.round(new Date().getTime() / 1000);
}

export const retrieveLoadDropsFromStorage = () => {
    let loadDropsString = storage(settings.LoadDropsData);
    let loadDrops = (loadDropsString != null) ? JSON.parse(loadDropsString) : [];
    return (loadDrops == null) ? [] : loadDrops;
}
