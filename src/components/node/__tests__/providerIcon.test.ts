import { describe, expect, it } from "vitest";
import { providerFavicon } from "@/components/node/ProviderIcon";

describe("providerFavicon", () => {
  it("derives the favicon from the purchase link origin", () => {
    expect(providerFavicon("https://www.example.com/aff.php?aff=123")).toEqual({
      src: "https://www.example.com/favicon.ico",
      hostname: "www.example.com",
    });
    expect(providerFavicon("http://example.com:8080/order")).toEqual({
      src: "http://example.com:8080/favicon.ico",
      hostname: "example.com",
    });
  });

  it("returns null when there is no usable purchase link", () => {
    expect(providerFavicon("")).toBeNull();
    expect(providerFavicon(null)).toBeNull();
    expect(providerFavicon(undefined)).toBeNull();
    expect(providerFavicon("not a url")).toBeNull();
    expect(providerFavicon("ftp://example.com/file")).toBeNull();
  });
});
