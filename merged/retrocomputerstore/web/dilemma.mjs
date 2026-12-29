import { $, button, options } from "./common.mjs";
import { flyerOrders } from "./model.mjs";

const money = cents => (cents / 100).toLocaleString("en-CA", {
  style: "currency", currency: "CAD", minimumFractionDigits: cents % 100 ? 2 : 0,
});

export function setupDilemma(items, cfg, showMachine) {
  const rounds = flyerOrders(items, cfg.colourComputers);
  const panel = $("dilemma"), picks = $("dilemma-picks"), result = $("dilemma-result");
  const choice = $("colour-choice"), copy = $("dilemma-copy"), retry = $("dilemma-retry");
  const launch = $("launch-dilemma");
  let selected = rounds[0], answered = false;

  function updateLink() {
    let url = "#dilemma=1983&view=" + (answered ? "answer" : "play");
    if (selected !== rounds[0]) url += "&with=" + encodeURIComponent(selected.computer.id);
    history.replaceState(history.state, "", url);
  }

  function show(guess) {
    const {one, two, computer, edition, drive, extra, base, dual, total, gap, winner} = selected;
    $("colour-edition").textContent = edition;
    $("dilemma-base").textContent = answered
      ? "One-drive TRS-80 Model 4 · " + money(base)
      : "Start with a TRS-80 Model 4 with one drive.";
    const feedback = $("dilemma-guess");
    feedback.hidden = guess == null;
    if (guess != null) feedback.textContent = guess === winner
      ? "Correct!" : "You picked “" + picks.children[guess].textContent + "”";
    const verdict = winner === 2 ? "It’s a tie!" :
      (winner ? "The computer" : "The drive") + " cost " + money(gap) + " more";
    result.textContent = answered ? verdict : "Which extra cost more?";
    $("drive-extra").textContent = "+" + money(drive);
    $("drive-total").textContent = money(dual) + " total";
    $("colour-extra").textContent = "+" + money(extra);
    $("colour-total").textContent = money(total) + " total";
    for (const ticket of panel.querySelectorAll(".ticket")) ticket.hidden = !answered;
    picks.hidden = answered;
    for (const [index, btn] of [...panel.querySelectorAll(".ad-model")].entries()) {
      const m = index ? computer : two;
      btn.toggleAttribute("data-store", answered);
      btn.setAttribute("aria-label", answered ? "See " + m.name + " in the store"
        : "Pick " + btn.textContent);
      btn.onclick = () => answered ? showMachine(m.id, "") : picks.children[index].click();
    }
    $("switch-colour").hidden = !answered;
    retry.hidden = !answered;
    choice.value = computer.id;
    copy.textContent = "Copy link";
    $("scan").href = selected.flyer;
    $("models").replaceChildren(...[one, two, computer].map(m =>
      button(m.name.replace("TRS-80 ", "") + " · " + money(Math.round(m.prices.CAD[0] * 100)),
        () => showMachine(m.id, ""), "plain")));
    panel.hidden = false;
    launch.hidden = true;
  }

  function reset() {
    selected = rounds[0];
    answered = false;
    $("proof").open = false;
    show();
    updateLink();
    result.focus({preventScroll:true});
    window.scrollTo(0, 0);
  }

  function restore() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (!location.hash || params.get("dilemma") === "1983") {
      answered = params.get("view") === "answer";
      selected = (answered && rounds.find(r => r.computer.id === params.get("with"))) || rounds[0];
      show();
    } else if (panel.hidden) {
      launch.hidden = false;
    }
  }

  for (const [index, btn] of [...picks.children].entries()) {
    btn.onclick = () => {
      answered = true;
      show(index);
      updateLink();
      result.focus({preventScroll:true});
    };
  }
  options(choice, rounds.map(r => [r.computer.id, r.edition]));
  choice.onchange = () => {
    selected = rounds.find(r => r.computer.id === choice.value);
    show();
    updateLink();
  };
  retry.onclick = reset;
  launch.onclick = event => { event.preventDefault(); reset(); };
  copy.onclick = async () => {
    updateLink();
    try {
      await navigator.clipboard.writeText(location.href);
      copy.textContent = "Copied!";
    } catch {
      copy.textContent = "Use address bar";
    }
  };
  window.addEventListener("hashchange", restore);
  restore();
  if (panel.dataset.pick !== undefined) {
    const queued = picks.children[Number(panel.dataset.pick)];
    delete panel.dataset.pick;
    for (const btn of picks.children) btn.removeAttribute("aria-pressed");
    if (!answered) queued?.click();
  }
}
