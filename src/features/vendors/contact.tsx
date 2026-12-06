/** Turns a stored phone number into a WhatsApp link (Indonesian numbers: 08xx -> 628xx). */
export function waLink(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  const intl = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

export function igLink(handle: string) {
  return `https://instagram.com/${handle.replace(/^@/, "")}`;
}
