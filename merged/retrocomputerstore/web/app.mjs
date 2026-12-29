import { setupDilemma } from "./dilemma.mjs?v=2";
import {
  $,
  el,
  box,
  link,
  button,
  options,
  read,
  ready,
  fail,
  params,
  meter,
} from "./common.mjs";
import { adjusted, shelf, order, bill } from "./model.mjs";
function machine(m) {
  const d = el("div", null, "machine " + m.shape);
  d.setAttribute("aria-hidden", "true");
  d.append(
    el("i", null, "case"),
    el("i", null, "screen"),
    el("i", null, "deck"),
    el("i", null, "badge"),
  );
  return box("div", "art", d);
}
async function main() {
  const inline = $("catalogue-data");
  const names = ["machines", "settings", "cpi", "canada"];
  const snapshot = inline && JSON.parse(inline.textContent);
  const [items, cfg, us, ca] = snapshot
    ? names.map(name => snapshot[name])
    : await Promise.all(names.map(read)); // Unbuilt web/ remains usable.
  const indexes = { USD: us, CAD: ca },
    base = cfg.base;
  let market = ["USD", "CAD"].includes(params.get("market"))
    ? params.get("market")
    : cfg.currency;
  let chosen = params.get("model") || cfg.example;
  const baskets = { USD: [], CAD: [] };
  baskets[market] = order((params.get("cart") || "").split(","), items, market);
  const dollars = (n) =>
    n.toLocaleString("en-CA", {
      style: "currency",
      currency: market,
      currencyDisplay: "code",
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    });
  const price = (m) => adjusted(m, market, indexes[market], base);
  const raw = (m) => m.prices[market][0];
  $("market").value = market;
  $("find").value = params.get("find") || "";
  $("basis").options[1].text = base + " dollars";
  if (params.get("basis") === "base") $("basis").value = "base";
  const budget = Number(params.get("budget") ?? cfg.budget);
  $("budget").value =
    Number.isFinite(budget) && budget >= 0 && budget <= 1e8
      ? budget
      : cfg.budget;
  function eras(value) {
    const decades = [
      ...new Set(
        items
          .filter((m) => m.prices[market])
          .map((m) => Math.floor(m.year / 10) * 10),
      ),
    ].sort();
    options(
      $("era"),
      [["", "Every decade"], ...decades.map((d) => [d, d + "s"])],
      value,
    );
  }
  function select(m) {
    chosen = m.id;
    draw();
    $("feature").scrollIntoView({ block: "nearest" });
    $("feature").focus({ preventScroll: true });
  }
  function totals() {
    const node = $("bill"),
      cart = baskets[market],
      total = bill(cart, market, indexes[market], base),
      limit = $("budget").valueAsNumber;
    const valid = Number.isFinite(limit) && limit >= 0 && limit <= 1e8;
    $("budgethint").textContent =
      "Budget in " +
      base +
      " " +
      market +
      ". Add one of each machine you like.";
    node.replaceChildren(
      ...cart.map((m) => {
        const remove = button(
          "Remove",
          () => {
            baskets[market] = cart.filter((x) => x !== m);
            draw();
          },
          "plain",
        );
        remove.setAttribute("aria-label", "Remove " + m.name);
        return box(
          "div",
          "order",
          button(
            m.name,
            () => {
              $("find").value = "";
              $("era").value = "";
              select(m);
            },
            "plain printable",
          ),
          el("b", (m.approx ? "≈ " : "") + dollars(price(m))),
          remove,
        );
      }),
    );
    if (!cart.length)
      node.append(
        el(
          "p",
          "The counter is empty. Select a machine and add it to your order.",
          "sub gap",
        ),
      );
    node.append(
      el("div", base + " total · " + cart.length + " selected", "eyebrow gap"),
      el(
        "div",
        (cart.some((m) => m.approx) ? "≈ " : "") + dollars(total),
        "big",
      ),
      meter(Math.min(total, limit), limit || 1),
      el(
        "p",
        valid
          ? dollars(Math.abs(limit - total)) +
              (total > limit ? " over budget" : " left to spend")
          : "Enter a budget from 0 to 100 million.",
        "balance",
      ),
    );
    $("clear").disabled = !cart.length;
  }
  function draw() {
    const rows = shelf(items, market, $("era").value, $("find").value),
      m = rows.find((x) => x.id === chosen) || rows[0],
      cart = baskets[market];
    if (m) chosen = m.id;
    $("count").textContent = rows.length + (rows.length === 1 ? " machine" : " machines");
    $("feature").tabIndex = -1;
    $("picks").replaceChildren(
      el("span", "Jump to"),
      ...cfg.picks
        .map((id) => items.find((x) => x.id === id))
        .filter((x) => x?.prices[market])
        .map((x) =>
          button(x.name, () => {
            $("find").value = "";
            $("era").value = "";
            select(x);
          }),
        ),
    );
    $("shelf").replaceChildren(
      ...rows.map((x) => {
        const b = button("", () => select(x), "card");
        b.setAttribute("aria-pressed", String(x === m));
        b.append(
          machine(x),
          el("small", String(x.year) + (x.advert ? " · Newspaper ad" : "")),
          el("strong", x.name),
          el(
            "span",
            (x.approx ? "≈ " : "") +
              dollars($("basis").value === "base" ? price(x) : raw(x)),
          ),
        );
        return b;
      }),
    );
    if (!m) {
      $("feature").replaceChildren(
        el(
          "p",
          "No matching machines. Clear your search, choose every decade or switch markets.",
        ),
      );
      totals();
      return;
    }
    chosen = m.id;
    const cpi = indexes[market],
      selected = cart.includes(m),
      approx = m.approx ? "≈ " : "";
    const add = button(
      selected ? "Remove from order" : "Add to order",
      () => {
        baskets[market] = selected ? cart.filter((x) => x !== m) : [...cart, m];
        draw();
        $("feature").querySelector("button").focus();
      },
      "primary",
    );
    $("feature").replaceChildren(
      box(
        "div",
        "display",
        machine(m),
        box(
          "div",
          "",
          el("div", m.year + "   /   " + market, "eyebrow"),
          el("h2", m.name),
          el("div", approx + dollars(raw(m)), "sticker"),
          el("p", "Period price · " + (m.approx ? "approximate" : "as quoted")),
          add,
        ),
      ),
      el("p", m.note, "gap"),
      el(
        "strong",
        approx + dollars(price(m)) + " in " + base + " buying power",
      ),
      el(
        "p",
        dollars(raw(m)) +
          " × " +
          cpi[base] +
          " (" +
          base +
          ") ÷ " +
          cpi[m.year] +
          " (" +
          m.year +
          ").",
        "sub",
      ),
      box(
        "div",
        "row",
        link(
          (m.advert ? "Open newspaper ad (PDF) · " : "Price source · ") +
            m.publisher +
            " ↗",
          m.prices[market][1],
        ),
        ...(m.further || []).map(([label, url]) => link(label + " ↗", url)),
        link("Find manuals ↗", "/manualshelf/?q=" + encodeURIComponent(m.name)),
        link("CPI source", "#sources"),
      ),
      el(
        "p",
        "Find manuals opens Manual Shelf and searches the Internet Archive for this model name.",
        "sub gap",
      ),
    );
    totals();
  }
  function canadian(id, find) {
    market = $("market").value = "CAD";
    eras("");
    $("find").value = find;
    select(items.find((x) => x.id === id));
  }
  $("canada").onclick = () => canadian("vic-ca", "");
  $("compare").onclick = () => {
    canadian("m83", "Model 100 · 8K");
    $("shelf").scrollIntoView({ block: "nearest" });
  };
  $("market").onchange = () => {
    market = $("market").value;
    eras("");
    $("find").value = "";
    draw();
  };
  $("find").oninput = $("era").onchange = $("basis").onchange = draw;
  $("budget").oninput = totals;
  $("clear").onclick = () => {
    baskets[market] = [];
    draw();
  };
  eras(params.get("era"));
  draw();
  setupDilemma(items, cfg, canadian);
  ready(() => ({
    market,
    model: chosen,
    cart: baskets[market].map((m) => m.id).join(","),
    budget: $("budget").value,
    basis: $("basis").value,
    find: $("find").value,
    era: $("era").value,
  }));
}
main().catch(fail);
