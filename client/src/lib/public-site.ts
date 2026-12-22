function safeHttpsUrl(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export const publicContact = {
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || undefined,
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || undefined,
  address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS?.trim() || undefined,
};

export const publicSocialLinks = [
  {
    label: "Instagram",
    href: safeHttpsUrl(process.env.NEXT_PUBLIC_INSTAGRAM_URL),
  },
  {
    label: "Facebook",
    href: safeHttpsUrl(process.env.NEXT_PUBLIC_FACEBOOK_URL),
  },
  {
    label: "LinkedIn",
    href: safeHttpsUrl(process.env.NEXT_PUBLIC_LINKEDIN_URL),
  },
].filter((link): link is { label: string; href: string } => Boolean(link.href));
