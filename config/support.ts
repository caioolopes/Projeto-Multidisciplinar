// Only a public HTTPS channel or a single e-mail recipient is supported.
function readSupportUrl(value?: string): string | null {
  const address = value?.trim();
  if (!address) return null;
  try {
    const url = new URL(address);
    if (
      url.protocol === "https:" &&
      url.hostname &&
      !url.username &&
      !url.password
    ) {
      return url.href;
    }
    if (/^mailto:[A-Z0-9._+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(address)) {
      return address;
    }
  } catch {
    // Invalid configuration uses the internal support page.
  }
  return null;
}

export const supportUrl = readSupportUrl(process.env.NEXT_PUBLIC_SUPPORT_URL);
