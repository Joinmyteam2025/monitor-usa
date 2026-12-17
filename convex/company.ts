declare const process: { env: Record<string, string | undefined> };

export const COMPANY = {
  legalName: "Garner Financial Partners LLC",
  productName: "MonitorUSA™.ai",
  supportEmail: "support@garnerfinancialpartners.com",
  phoneDisplay: "208-254-2452",
  phoneTel: "+12082542452",
  street: "15169 N Scottsdale Rd Suite 205",
  city: "Scottsdale",
  region: "AZ",
  postalCode: "85254",
};

export function companyAddressBlock(): string {
  return [
    COMPANY.legalName,
    COMPANY.street,
    `${COMPANY.city}, ${COMPANY.region} ${COMPANY.postalCode}`,
    COMPANY.phoneDisplay,
    COMPANY.supportEmail,
  ].join("\n");
}

export function siteUrl(): string {
  const env =
    typeof process !== "undefined" ? process.env.SITE_URL : undefined;
  return (env || "https://monitorusa.ai").replace(/\/$/, "");
}
