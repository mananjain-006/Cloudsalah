import { CONFIG, RATES } from "./config";
import { recommend } from "./recommend";
const r2 = (n) => Math.round(n * 100) / 100;
const sum = (arr) => arr.reduce((a, b) => a + b, 0);

// Har ghante ke liye kitne instances chahiye
export function instancesNeeded(traffic, capacity) {
  return traffic.map((rps) =>
    Math.max(
      CONFIG.minInstances,
      Math.ceil((rps * 100) / (capacity * CONFIG.targetUtilisation))
    )
  );
}

function validate(input) {
  if (!input || typeof input !== "object") return "Body must be a JSON object";
  const { traffic } = input;
  if (
    !Array.isArray(traffic) ||
    traffic.length !== 24 ||
    traffic.some((v) => typeof v !== "number" || v < 0)
  ) {
    return "traffic must be 24 numbers, each 0 or more";
  }
  for (const key of ["users", "storageGb", "dataOutGb"]) {
    if (!Number.isFinite(input[key]) || input[key] < 0) {
      return key + " must be a number, 0 or more";
    }
  }
  return null;
}

function makeOption(key, label, detail, compute, storage, transfer) {
  return {
    key,
    label,
    detail,
    compute: r2(compute),
    storage: r2(storage),
    transfer: r2(transfer),
    total: r2(compute + storage + transfer),
  };
}
export function simulate(traffic, size) {
  const vm = RATES.vm[size];
  const delay = CONFIG.scaleUpDelayHours;
  const needed = instancesNeeded(traffic, vm.capacity);

  // Ghante h mein jo instances chal rahe hain, wo `delay` ghante pehle ke traffic ke hisaab se the
  // (curve roz repeat hoti hai, isliye 24 ke hisaab se ghoomta hai)
  const active = needed.map((_, h) => needed[(((h - delay) % 24) + 24) % 24]);

  const fixedInstances = Math.max(...needed);
  const fixedHours = fixedInstances * 24;
  const neededHours = sum(needed);
  const wastePercent = ((fixedHours - neededHours) / fixedHours) * 100;

  const fixedCost = fixedHours * vm.price * RATES.month.days;
  const scaledCost = sum(active) * vm.price * RATES.month.days;

  const breachHours = [];
  needed.forEach((n, h) => {
    if (active[h] < n) breachHours.push(h);
  });

  return {
    size,
    needed,
    active,
    fixedInstances,
    wastePercent: r2(wastePercent),
    fixedCost: r2(fixedCost),
    scaledCost: r2(scaledCost),
    saved: r2(fixedCost - scaledCost),
    breachHours,
  };
}
export function estimate(input) {
  const problem = validate(input);
  if (problem) return { error: problem };

  const { users, traffic, storageGb, dataOutGb } = input;
  const { days, hours } = RATES.month;
  const storage = storageGb * RATES.storagePerGb;
  const transfer = dataOutGb * RATES.transferPerGb;

  // IaaS: har VM size try karo, sabse sasta chuno
  const sizes = Object.entries(RATES.vm).map(([size, vm]) => {
    const counts = instancesNeeded(traffic, vm.capacity);
    return {
      size,
      onDemand: sum(counts) * vm.price * days,
      reserved:
        Math.max(...counts) * vm.price * (1 - RATES.reservedDiscount) * hours,
    };
  });
  const bestOnDemand = sizes.reduce((a, b) => (b.onDemand < a.onDemand ? b : a));
  const bestReserved = sizes.reduce((a, b) => (b.reserved < a.reserved ? b : a));

  // PaaS
  const paasCounts = instancesNeeded(traffic, RATES.paas.capacity);
  const paasCompute = sum(paasCounts) * RATES.paas.price * days;

  // SaaS: storage aur transfer subscription mein shamil maane hain
  const saasCompute = users * RATES.saasPerUser;

  // On-premise: peak ke hisaab se fixed servers
  const servers = instancesNeeded([Math.max(...traffic)], RATES.onPrem.capacity)[0];
  const perServer =
    RATES.onPrem.oneTime / RATES.onPrem.months + RATES.onPrem.monthlyUpkeep;

  const options = [
    makeOption("iaas_on_demand", "IaaS on-demand", bestOnDemand.size + " VM", bestOnDemand.onDemand, storage, transfer),
    makeOption("iaas_reserved", "IaaS reserved", bestReserved.size + " VM", bestReserved.reserved, storage, transfer),
    makeOption("paas", "PaaS", "app instances", paasCompute, storage, transfer),
    makeOption("saas", "SaaS", users + " users", saasCompute, 0, 0),
    makeOption("on_premise", "On-premise", servers + " server(s)", servers * perServer, 0, 0),
  ];

  const cheapest = options.reduce((a, b) => (b.total < a.total ? b : a));
   const base = { peakRps: Math.max(...traffic), options, cheapest: cheapest.key };
  return {
    ...base,
    recommendation: recommend(input, base),
    simulation: simulate(traffic, bestOnDemand.size),
  };
}