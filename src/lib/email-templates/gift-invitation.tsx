import * as React from "react";
import { Heading, Link, Text } from "@react-email/components";
import { XellvioLayout, Eyebrow, CTA, BRAND, FONT, h1, p, muted, link } from "./_xellvio-layout";

const safe = (url: unknown) => (typeof url === "string" && /^https:\/\//i.test(url) ? url : "https://xellvio.com");

function GiftInvitation(d: Record<string, any>) {
  const firstName = String(d.firstName ?? "").trim() || "there";
  const giftUrl = safe(d.giftUrl);
  return (
    <XellvioLayout preview="A thank-you gift from Xellvio is waiting for you." background="#ffffff">
      <Eyebrow>Customer Appreciation 2027</Eyebrow>
      <Heading as="h1" style={{ ...h1, fontSize: "26px", lineHeight: "34px" }}>Happy New Year, {firstName}!</Heading>
      <Text style={p}>
        As we begin 2027, we want to take a moment to appreciate the customers who have been an important part of
        Xellvio's journey.
      </Text>
      <Text style={p}>
        You have been recognized as one of our <strong style={{ color: BRAND.dark }}>top three valued customers</strong>,
        and we would love to celebrate your loyalty and continued trust with an exclusive Xellvio appreciation gift
        package.
      </Text>
      <Text style={p}>
        Your personalized surprise is specially prepared for you as a token of our gratitude. We're keeping what's inside a secret until it arrives.
      </Text>
      <Text style={p}>
        To help us customize your package and deliver it to your preferred address, please complete the short form
        below.
      </Text>
      <CTA href={giftUrl}>Claim your exclusive gift</CTA>
      <Text style={{ ...muted, marginTop: "14px" }}>
        The gift is completely complimentary, including delivery. This link is personal to you — please don't forward it.
      </Text>
      <Text style={muted}>
        Button not working? Copy this link into your browser:<br />
        <Link href={giftUrl} style={{ ...link, wordBreak: "break-all" }}>{giftUrl}</Link>
      </Text>
      <Text style={p}>
        Thank you for being part of the Xellvio journey. We look forward to supporting your business and celebrating
        even greater milestones together in 2027.
      </Text>
      <Text style={{ ...p, marginTop: "22px" }}>
        Warm regards,<br />
        <strong style={{ color: BRAND.dark, fontFamily: FONT }}>Samuel</strong><br />
        The Xellvio Team<br />
        <Link href="https://xellvio.com" style={link}>https://xellvio.com</Link>
      </Text>
    </XellvioLayout>
  );
}

export const template = {
  component: GiftInvitation,
  subject: "Happy New Year — a thank-you gift from Xellvio is waiting for you",
  displayName: "Appreciation gift invitation",
  previewData: { firstName: "Drey", giftUrl: "https://xellvio.com/gift/example" },
};
