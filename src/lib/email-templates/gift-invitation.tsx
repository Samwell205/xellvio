import * as React from "react";
import { Heading, Img, Link, Text } from "@react-email/components";
import { XellvioLayout, Eyebrow, CTA, BRAND, FONT, h1, p, muted, link } from "./_xellvio-layout";

export const GIFT_IMAGE_URL =
  "https://xellvio.com/__l5e/assets-v1/2e339f5e-e94d-4e4d-8195-49167efc3d09/gift-box-2027.jpg";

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
      <Img
        src={GIFT_IMAGE_URL}
        width="552"
        alt="The Xellvio appreciation gift package: a T-shirt, cap, tumbler, notebook and pen, and appreciation letter in a blue gift box"
        style={{ display: "block", width: "100%", maxWidth: "552px", height: "auto", border: 0, borderRadius: "12px", marginTop: "22px" }}
      />
      <Text style={p}>
        We've put together a collection of personalized gifts, specially prepared for you as a token of our gratitude.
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
