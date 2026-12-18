export const RULES = [
  "If OS-level control is needed, recommend IaaS.",
  "Otherwise, if the SaaS monthly total is not more than the PaaS total, recommend SaaS.",
  "Otherwise, recommend PaaS.",
  "If data does not have to stay on campus, recommend the Public cloud.",
  "If data must stay on campus and on-premise is the cheapest option, recommend Private.",
  "If data must stay on campus but on-premise is not the cheapest, recommend Hybrid: sensitive data on campus, extra traffic in the cloud.",
  "Community cloud is for several institutions sharing one setup. The form does not ask about this, so it is never recommended.",
];

const rupees = (n) => "₹" + n.toLocaleString("en-IN");

export function recommend(input, result) {
  const get = (key) => result.options.find((o) => o.key === key);
  const reasons = [];
  let serviceModel;
  let deploymentModel;

  if (input.osControl) {
    serviceModel = "IaaS";
    reasons.push("You need OS-level control, and only IaaS gives you the operating system.");
  } else if (get("saas").total <= get("paas").total) {
    serviceModel = "SaaS";
    reasons.push(
      "SaaS costs " + rupees(get("saas").total) + " a month, which is not more than PaaS at " +
        rupees(get("paas").total) + ", so ready-made software wins."
    );
  } else {
    serviceModel = "PaaS";
    reasons.push(
      "You do not need OS control, and PaaS at " + rupees(get("paas").total) +
        " is cheaper than SaaS at " + rupees(get("saas").total) + " for " + input.users + " users."
    );
  }

  if (!input.dataOnCampus) {
    deploymentModel = "Public";
    reasons.push("Data can stay in the cloud, so the public cloud is cheapest and scales best.");
  } else if (result.cheapest === "on_premise") {
    deploymentModel = "Private";
    reasons.push("Data must stay on campus and on-premise is also the cheapest option, so a private cloud fits.");
  } else {
    deploymentModel = "Hybrid";
    reasons.push("Data must stay on campus, but on-premise is not the cheapest, so keep data on campus and use the cloud for extra traffic.");
  }

  return { serviceModel, deploymentModel, reasons };
}