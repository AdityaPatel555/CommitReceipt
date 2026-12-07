import type { ReceiptData } from "@commitreceipt/shared";

export function buildDeepLinkUrl(
  receipt: ReceiptData,
  origin: string = window.location.origin
): string {
  const url = new URL("/", origin);
  if (receipt.mode === "repo") {
    url.searchParams.set("repo", receipt.subject.handle);
  } else {
    url.searchParams.set("u", receipt.subject.slug);
  }
  return url.toString();
}

export function buildXShareIntentUrl(
  receipt: ReceiptData,
  shareUrl: string
): string {
  const intent = new URL("https://twitter.com/intent/tweet");
  intent.searchParams.set("text", receipt.shareSummary);
  intent.searchParams.set("url", shareUrl);
  return intent.toString();
}
