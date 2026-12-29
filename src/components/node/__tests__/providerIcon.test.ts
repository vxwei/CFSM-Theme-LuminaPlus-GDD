import { describe, expect, it } from "vitest";
import { providerFavicon } from "@/components/node/ProviderIcon";

describe("providerFavicon", () => {
  it("prefers the provider website over the purchase link", () => {
    expect(
      providerFavicon("https://www.oracle.com/cloud/", "https://aff.example.com/?a=1"),
    ).toEqual({
      src: "https://www.oracle.com/favicon.ico",
      hostname: "www.oracle.com",
    });
  });

  it("falls back to the purchase link origin when no provider website is set", () => {
    expect(providerFavicon("", "https://www.example.com/aff.php?aff=123")).toEqual({
      src: "https://www.example.com/favicon.ico",
      hostname: "www.example.com",
    });
    expect(providerFavicon(null, "http://example.com:8080/order")).toEqual({
      src: "http://example.com:8080/favicon.ico",
      hostname: "example.com",
    });
  });

  it("accepts a bare domain for the provider website", () => {
    expect(providerFavicon("oracle.com")).toEqual({
      src: "https://oracle.com/favicon.ico",
      hostname: "oracle.com",
    });
  });

  it("returns null when neither source is usable", () => {
    expect(providerFavicon("", "")).toBeNull();
    expect(providerFavicon(null, null)).toBeNull();
    expect(providerFavicon(undefined, undefined)).toBeNull();
    expect(providerFavicon("not a url")).toBeNull();
  });
});
