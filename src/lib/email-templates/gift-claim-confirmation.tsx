import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { XellvioLayout, Eyebrow, CTA, StatusBox, DetailRows, BRAND, h1, p, muted } from "./_xellvio-layout";

const safe = (url: unknown) => (typeof url === "string" && /^https:\/\//i.test(url) ? url : "https://xellvio.com");
const text = (v: unknown) => String(v ?? "").trim();

function GiftClaimConfirmation(d: Record<string, any>) {
  const firstName = text(d.firstName) || "there";
  const rows = [
    { label: "Recipient", value: text(d.fullName) },
    { label: "Name on your gifts", value: text(d.customName) },
    { label: "Your preferences", value: text(d.shirt) },
    { label: "Deliver to", value: text(d.address) },
    { label: "Phone", value: text(d.phone) },
  ].filter((r) => r.value);
  return (
    <XellvioLayout preview="We've received your details — your Xellvio gift is being prepared." background="#ffffff">
      <Eyebrow>Customer Appreciation 2027</Eyebrow>
      <Heading as="h1" style={h1}>Your gift is confirmed, {firstName}</Heading>
      <Text style={p}>
        Thank you — we've received your details and your personalized Xellvio appreciation package is now being
        prepared.
      </Text>
      <StatusBox tone="success" label="Claim received.">
        The gift and its delivery are completely complimentary. There is nothing to pay.
      </StatusBox>
      {rows.length > 0 && <DetailRows rows={rows} />}
      <Text style={p}>
        We'll add your tracking details as soon as your package ships. You can check its progress any time using your
        personal link.
      </Text>
      <CTA href={safe(d.giftUrl)}>View your gift status</CTA>
      <Text style={muted}>
        Spotted a mistake in your details? Just reply to this email and we'll correct it before your package ships.
      </Text>
      <Text style={{ ...p, marginTop: "22px" }}>
        Warm regards,<br />
        <strong style={{ color: BRAND.dark }}>Samuel</strong><br />
        The Xellvio Team
      </Text>
    </XellvioLayout>
  );
}

export const template = {
  component: GiftClaimConfirmation,
  subject: "Your Xellvio appreciation gift is confirmed",
  displayName: "Appreciation gift claim confirmation",
  previewData: {
    firstName: "Drey",
    fullName: "Drey Johnny",
    customName: "DREY",
    shirt: "Black, size L",
    address: "12 Allen Avenue, Ikeja, Lagos 100271, Nigeria",
    phone: "+234 803 123 4567",
    giftUrl: "https://xellvio.com/gift/example",
  },
};
