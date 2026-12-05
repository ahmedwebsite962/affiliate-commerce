import { describe, expect, it } from "vitest";
import { absoluteImage, mapCategory, mapProductSummary } from "@/lib/integrations/easyorders/mappers";

describe("EasyOrders image paths", () => {
  it("keeps https URLs and completes relative and protocol-less ones", () => {
    expect(absoluteImage("https://files.easy-orders.net/a.jpg")).toBe("https://files.easy-orders.net/a.jpg");
    expect(absoluteImage("/demo/p4.png")).toBe("https://app.easy-orders.net/demo/p4.png");
    expect(absoluteImage("//cdn.example.com/x.png")).toBe("https://cdn.example.com/x.png");
  });

  it("drops unsafe or empty values", () => {
    expect(absoluteImage("http://insecure.com/a.jpg")).toBeNull();
    expect(absoluteImage("javascript:alert(1)")).toBeNull();
    expect(absoluteImage("/../etc/passwd")).toBeNull();
    expect(absoluteImage("  ")).toBeNull();
    expect(absoluteImage(null)).toBeNull();
  });

  it("applies to products and categories", () => {
    const p = mapProductSummary({ id: "1", name: "ساعة", slug: "watch", price: 300, thumb: "/demo/p4.png", images: ["/demo/p4.png", "https://files.easy-orders.net/b.jpg"] } as never);
    expect(p.thumb).toBe("https://app.easy-orders.net/demo/p4.png");
    expect(p.images).toEqual(["https://app.easy-orders.net/demo/p4.png", "https://files.easy-orders.net/b.jpg"]);
    expect(mapCategory({ id: "c", name: "ساعات", slug: "watches", thumb: "/demo/cat4.jpg", parent_id: null } as never).thumb).toBe(
      "https://app.easy-orders.net/demo/cat4.jpg",
    );
  });
});
