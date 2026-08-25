// playerPortraitNearChatButton.js
import { MODULE_ID, FLAG_PORTRAIT_SHOWN } from "../core/constants.js";

function getLinkedCharacter() {
  return game.user?.character ?? null;
}

function isShown(actor) {
  return !!foundry.utils.getProperty(actor, FLAG_PORTRAIT_SHOWN);
}

async function toggleMyPortrait() {
  const actor = getLinkedCharacter();
  if (!actor) {
    ui.notifications?.warn?.("No linked character assigned to your user.");
    return;
  }
  if (!(game.user?.isGM || actor.isOwner)) {
    ui.notifications?.warn?.("You don’t have permission to control this character.");
    return;
  }

  const next = !isShown(actor);
  await actor.update({ [FLAG_PORTRAIT_SHOWN]: next });
}

function upsertButton() {
  // world setting gate
  let enabled = true;
  try { enabled = !!game.settings.get(MODULE_ID, "playerPortraitToolbarButton"); } catch (_) {}
  if (!enabled) return;

  // players only (как ты просил)
  if (game.user?.isGM) return;

  // Ищем уже существующую кнопку "глаз" (она создаётся в portraits.js)
  const eyeBtn = document.getElementById("ginzzzu-portrait-ui-toggle-btn");
  if (!eyeBtn) return;

  // Не дублируем
  if (document.getElementById("ginzzzu-player-portrait-toggle-btn")) return;

  // Создаём кнопку
  const btn = document.createElement("button");
  btn.id = "ginzzzu-player-portrait-toggle-btn";
  btn.className = "ginzzzu-portrait-btn ginzzzu-player-portrait-btn";
  btn.style.pointerEvents = "auto";
  btn.innerHTML = '<i class="fas fa-theater-masks" aria-hidden="true"></i>';

  const actor = getLinkedCharacter();
  const active = actor ? isShown(actor) : false;

  // Tooltip (без новых переводов, раз ты сейчас не добавляешь их)
  btn.title = game.i18n.localize(active ? "GINZZZUPORTRAITS.playerHidePortrait": "GINZZZUPORTRAITS.playerShowPortrait");
  btn.setAttribute("aria-pressed", active ? "true" : "false");

  const paintState = (state) => {
    btn.setAttribute("aria-pressed", state ? "true" : "false");
    btn.title = game.i18n.localize(state ? "GINZZZUPORTRAITS.playerHidePortrait": "GINZZZUPORTRAITS.playerShowPortrait");
    btn.classList.toggle("active", state);
  };

  btn.addEventListener("click", async (ev) => {
    ev.preventDefault();
    ev.stopPropagation();

    // Paint the next state before the write, not after it resolves.
    const before = getLinkedCharacter();
    const next = before ? !isShown(before) : false;
    if (before) paintState(next);

    await toggleMyPortrait();

    const a = getLinkedCharacter();
    const now = a ? isShown(a) : false;
    if (now !== next) paintState(now);
  });

  // Вставляем рядом с глазом
  eyeBtn.insertAdjacentElement("afterend", btn);
}

Hooks.once("ready", () => {
  // The anchor button announces itself, so wait for that event instead of polling
  // every 150ms for up to 3 seconds before this button could appear.
  upsertButton();
  if (document.getElementById("ginzzzu-player-portrait-toggle-btn")) return;

  const onAnchorReady = () => {
    upsertButton();
    if (document.getElementById("ginzzzu-player-portrait-toggle-btn")) {
      document.removeEventListener("ginzzzu-portraits:ui-toggle-ready", onAnchorReady);
    }
  };
  document.addEventListener("ginzzzu-portraits:ui-toggle-ready", onAnchorReady);
});
