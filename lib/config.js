export const CONFIG = {
  rollNo: "2500320100676",
  problem: 2,
  targetUtilisation: 70, 
  minInstances: 1,
  scaleUpDelayHours: 1,
};
export const RATES = {
  month: { days: 30, hours: 720 },
  vm: {
    small: { price: 4, capacity: 100 },
    medium: { price: 8, capacity: 200 },
    large: { price: 16, capacity: 400 },
  },
  reservedDiscount: 0.4,
  paas: { price: 6, capacity: 150 },
  saasPerUser: 150,
  onPrem: { capacity: 400, oneTime: 240000, months: 36, monthlyUpkeep: 3000 },
  storagePerGb: 2,
  transferPerGb: 5,
};