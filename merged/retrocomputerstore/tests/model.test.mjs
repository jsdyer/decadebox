import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (name) =>
  JSON.parse(
    readFileSync(new URL("../web/data/" + name + ".json", import.meta.url)),
  );
import { adjusted, order, bill, shelf, flyerOrders } from "../web/model.mjs";
test("market and price year are explicit", () => {
  const rows = read("machines"),
    us = read("cpi"),
    ca = read("canada");
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length);
  for (const r of rows)
    for (const [m, [price, url]] of Object.entries(r.prices)) {
      assert.ok(price > 0 && url.startsWith("https://"));
      assert.ok(adjusted(r, m, m === "CAD" ? ca : us, 2025) > 0);
    }
  assert.equal(
    adjusted(
      rows.find((r) => r.id === "c64"),
      "USD",
      us,
      2025,
    ),
    1985.04,
  );
  assert.deepEqual(
    order(["c64", "mini", "mini"], rows, "CAD").map((r) => r.id),
    ["mini"],
  );
});
test("new machines use the same real-dollar budget", () => {
  const a = {
    id: "extra",
    year: 1981,
    name: "Extra",
    prices: { USD: [100, "link"] },
  };
  assert.equal(shelf([a], "USD", 1980, "extra")[0], a);
  assert.equal(bill([a], "USD", { 1981: 2, 2000: 6 }, 2000), 300);
});

test("common model codes find a single matching machine", () => {
  for (const name of ["C64", "c-64", "C 64", "Commodore 64"]) {
    assert.deepEqual(shelf(read("machines"), "USD", "", name).map(row => row.id), ["c64"]);
  }
  assert.deepEqual(shelf(read("machines"), "USD", "1970", "C64"), []);
});

test("a single 1983 ad supports both orders and all three sticker prices", () => {
  const rows = flyerOrders(read("machines"), read("settings").colourComputers);
  assert.deepEqual(rows.map(r => [r.computer.id, r.extra, r.total, r.gap, r.winner]), [
    ["coco-e", 49900, 299800, 100, 0],
    ["coco", 34900, 284800, 15100, 0],
    ["coco32", 64900, 314800, 14900, 1],
  ]);
  for (const r of rows) {
    assert.equal(r.base, 249900);
    assert.equal(r.dual, 299900);
    assert.equal(r.drive, 50000);
    assert.match(r.flyer, /Pilot19830518\.pdf#page=41$/);
  }
});

test("another configured model can tie or win by a cent, but must share the ad", () => {
  const machines = read("machines"), {colourComputers} = read("settings");
  const extra = structuredClone(machines.find(m => m.id === "coco-e"));
  extra.id = "another";
  machines.push(extra);
  function last() { return flyerOrders(machines, [...colourComputers, extra.id]).at(-1); }
  extra.prices.CAD[0] = 500;
  assert.equal(last().winner, 2);
  extra.prices.CAD[0] = 500.01;
  assert.equal(last().winner, 1);
  assert.equal(last().gap, 1);
  extra.prices.CAD[1] = "https://example.org/another-flyer.pdf";
  assert.throws(last, /1983 flyer/);
  assert.throws(() => flyerOrders(machines, ["cc2e"]), /1983 flyer/);
});
