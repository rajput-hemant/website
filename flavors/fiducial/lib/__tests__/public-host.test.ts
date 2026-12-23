import { describe, expect, it } from "vitest";

import { publicHost } from "../public-host";

describe("publicHost", () => {
  it("prints a public name", () => {
    expect(publicHost("https://example.com/")).toBe("example.com");
    expect(publicHost("https://www.rajputhemant.dev")).toBe(
      "www.rajputhemant.dev"
    );
    expect(publicHost("https://Portfolio.Example.ORG./x")).toBe(
      "portfolio.example.org"
    );
  });

  it("never prints localhost", () => {
    expect(publicHost("http://localhost:3000")).toBeNull();
    expect(publicHost("http://app.localhost")).toBeNull();
    expect(publicHost("http://devbox")).toBeNull();
  });

  it("never prints a local network name", () => {
    for (const url of [
      "http://my-mac.local",
      "http://nas.lan",
      "http://router.home",
      "http://svc.internal",
      "http://site.test",
      "http://printer.home.arpa",
    ]) {
      expect(publicHost(url)).toBeNull();
    }
  });

  it("never prints a private, loopback or link-local IPv4 address", () => {
    for (const ip of [
      "127.0.0.1",
      "127.1.2.3",
      "0.0.0.0",
      "10.0.0.5",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.20",
      "169.254.10.10",
      "100.64.0.1",
    ]) {
      expect(publicHost(`http://${ip}:3000`)).toBeNull();
    }
  });

  it("lets a public IPv4 address through, and only that", () => {
    expect(publicHost("http://172.32.0.1")).toBe("172.32.0.1");
    expect(publicHost("http://8.8.8.8")).toBe("8.8.8.8");
  });

  it("never prints a local IPv6 address", () => {
    for (const ip of [
      "::1",
      "::",
      "fd12:3456::1",
      "fe80::1",
      "::ffff:192.168.0.1",
    ]) {
      expect(publicHost(`http://[${ip}]:3000`)).toBeNull();
    }
    expect(publicHost("http://[2001:4860:4860::8888]")).toBe(
      "[2001:4860:4860::8888]"
    );
  });

  it("rejects what is not a URL", () => {
    expect(publicHost("")).toBeNull();
    expect(publicHost("not a url")).toBeNull();
  });
});
