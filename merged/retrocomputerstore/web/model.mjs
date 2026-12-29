export function adjusted(m, market, cpi, base) {
  return (
    Math.round((m.prices[market][0] * 100 * cpi[base]) / cpi[m.year]) / 100
  );
}
export function shelf(items, market, era, query) {
  const search = query.trim().toLowerCase();
  const compact = search.replace(/[ -]/g, "");
  return items.filter(
    (m) =>
      m.prices[market] &&
      (!era || Math.floor(m.year / 10) * 10 === +era) &&
      ((compact && m.id.toLowerCase() === compact) || (m.name + " " + m.year + " " + m.note)
        .toLowerCase()
        .includes(search)),
  );
}
export function order(ids, items, market) {
  return [...new Set(ids)]
    .map((id) => items.find((m) => m.id === id && m.prices[market]))
    .filter(Boolean);
}
export function bill(items, market, cpi, base) {
  return (
    items.reduce(
      (sum, m) => sum + Math.round(100 * adjusted(m, market, cpi, base)),
      0,
    ) / 100
  );
}

// Both orders start with the one-drive machine. Compare advertised sticker
// prices (in cents), never the inflation-adjusted counter or regular prices.
export function flyerOrders(items, computers) {
  const one = items.find(m => m.id === "four1");
  const two = items.find(m => m.id === "four2");
  const flyer = one?.prices.CAD?.[1];
  function cents(m) {
    const [price, link] = m.prices.CAD ?? [];
    if (link !== flyer || !link?.startsWith("https://") || m.year !== 1983 ||
        !m.advert || m.approx || !(price > 0) || !Number.isFinite(price))
      throw Error("Expected a quoted CAD price in the May 1983 flyer");
    return Math.round(price * 100);
  }
  const base = cents(one);
  const dual = cents(two);
  const drive = dual - base;
  return computers.map(id => {
    const computer = items.find(m => m.id === id);
    const extra = cents(computer);
    const gap = Math.abs(drive - extra);
    const winner = drive === extra ? 2 : drive > extra ? 0 : 1;
    return {
      one, two, computer, flyer, base, dual, drive, extra, total: base + extra,
      gap, winner, edition: computer.name.split(" · ").at(-1),
    };
  });
}
