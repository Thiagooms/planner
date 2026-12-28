const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

export const isLocalDatabase = (url: URL) => LOCAL_HOSTS.includes(url.hostname);

export const isPooledDatabase = (url: URL) => url.hostname.split(".")[0].endsWith("-pooler");

export function secureConnectionString(connectionString: string) {
  const url = new URL(connectionString);
  if (!isLocalDatabase(url)) url.searchParams.set("sslmode", "verify-full");
  return url.href;
}
