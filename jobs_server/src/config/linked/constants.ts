export const { COOKIE_LIFE, ACCESS_COOKIE, CLUSTER_SECRET_HEADER } = (() => {
  if (process.env.APP_ENV === "production") {
    return {
      COOKIE_LIFE: 1000 * 60 * 60 * 24 * 15, // 1000 milliseconds * 60 seconds * 60 minutes * 24 hours * 15 days;
      ACCESS_COOKIE: "axt", // access-token
      CLUSTER_SECRET_HEADER: "interal-livo-id", // api token header
    };
  }
  return {
    COOKIE_LIFE: 1000 * 60 * 60 * 5,
    ACCESS_COOKIE: "access-token", // access-token
    CLUSTER_SECRET_HEADER: "cluster_secret_header", // api token header
  };
})();

export const API_TOKEN_HEADER = "api-token"; // api token header
export const SNAPSHOT_DIR = "/livo_data/livo-snapshots";
export const BACKUPS_DIR = "/livo_data/livo_backups";
export const COUNTRY_CODE = process.env.COUNTRY_CODE || "212";
export const PORT = process.env.PORT || 8080;
export const TLS_PORT = process.env.TLS_PORT || 8443;
export const DEFAULT_REFERRAL_RATE = 5;
export const DEFAULT_SMS_RATE = 0.5;
