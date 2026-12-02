"use strict";

const journeySaveKey = "coordinate-lab-expedition-v1";
const journeyHistoryKey = "coordinate-lab-expedition-history-v1";

function readJourneyHistory() {
  try {
    const history = JSON.parse(localStorage.getItem(journeyHistoryKey));
    if (Array.isArray(history)) return history;
  } catch {}
  return [];
}

function recordJourneyResult(run, journey) {
  const record = { won: run.phase === "win", act: journey.act + 1, floor: (journey.room?.floor ?? -1) + 1, turns: run.turns };
  try {
    localStorage.setItem(journeyHistoryKey, JSON.stringify([record, ...readJourneyHistory()].slice(0, 12)));
  } catch {}
}

function makeJourneySave(run, journey, tutorialStep, builder, selected, zoom) {
  const { random, ...combat } = run;
  const { run: owner, room, visited, relics, supplies: inventory, shopRelic, shopSupply, event, cache, reward, bossChoices, ...route } = journey;
  return { version: 1, combat, tutorialStep, builder, selected, zoom, route: {
    ...route,
    room: room?.id,
    visited: visited.map(node => node.id),
    relics: relics.map(item => item.name),
    supplies: inventory.map(item => item.name),
    shopRelic: shopRelic?.name,
    shopSupply: shopSupply?.name,
    event: event?.name,
    cache: cache?.name,
    reward: reward && { ...reward, relic: reward.relic?.name, supply: reward.supply?.name },
    bossChoices: bossChoices?.map(item => item.name)
  } };
}

function restoreJourneySave(save) {
  if (save?.version !== 1 || !Array.isArray(save.combat?.deck) || !Array.isArray(save.route?.rows) ||
      save.route.rows.length !== routeLayout.length || !journeyActs[save.route.act]) return null;
  const run = Object.assign(Object.create(Expedition.prototype), save.combat, { random: Math.random });
  const restoreCard = (card, tutorial = false) => {
    if (tutorial && [";", "*"].includes(card.value)) return { ...card, ...operatorCard("+") };
    return card.value === ";" ? { ...card, label: operators[";"].label } : card;
  };
  run.deck = run.deck.map(card => restoreCard(card));
  for (const pile of ["hand", "drawPile", "discard", "exhausted"]) {
    run[pile] = (run[pile] ?? []).map(card => restoreCard(card, run.index === 0));
  }
  run.seenCardGuides ??= [];
  if (!run.deckRules) {
    run.deck = run.deck.filter(card => !(card.id < 23 && isWave(card.value)));
    run.deckRules = 1;
  }
  const route = save.route;
  const awaitingStarterDeck = run.index === 0 && ["battle", "starter-deck"].includes(route.stage);
  const updateStarterDeck = awaitingStarterDeck && run.deckRules < starterDeckVersion;
  if (updateStarterDeck) run.setStarterDeck();
  const findNode = id => route.rows.flat().find(node => node.id === id);
  const findRelic = name => [...keepsakes, ...bossKeepsakes].find(item => item.name === name);
  const findSupply = name => supplies.find(item => item.name === name);
  const event = routeEvents.find(item => item.name === route.event);
  const journey = Object.assign(Object.create(Journey.prototype), route, {
    run,
    room: findNode(route.room) ?? null,
    visited: route.visited.map(findNode).filter(Boolean),
    relics: route.relics.map(findRelic).filter(Boolean),
    supplies: route.supplies.map(findSupply).filter(Boolean),
    shopRelic: findRelic(route.shopRelic),
    shopSupply: findSupply(route.shopSupply),
    event,
    seenEvents: route.seenEvents ?? (event ? [event.name] : []),
    eventPage: event?.pages?.[route.eventPage - 1] ? route.eventPage : 0,
    cache: findRelic(route.cache),
    stock: route.stock?.map(item => ({ ...item, card: restoreCard(item.card) })),
    reward: route.reward && { ...route.reward, cards: route.reward.cards.map(card => restoreCard(card)),
      relic: findRelic(route.reward.relic), supply: findSupply(route.reward.supply) },
    bossChoices: route.bossChoices?.map(findRelic).filter(Boolean)
  });
  if (journey.stage === "event" && !event) journey.leave();
  if (updateStarterDeck && route.stage === "starter-deck" && journey.reward) {
    journey.reward.cards = journey.rollCards(3, tutorialRewardPool);
  }
  if (route.stage === "reward" && route.act === 0 && route.fights === 1 && journey.reward) {
    const cards = journey.reward.cards;
    const basic = cards.filter(card => ![";", "*", "-"].includes(card.value) && card.kind !== "function");
    if (basic.length < cards.length) {
      const candidates = tutorialRewardPool.filter(card => !basic.some(kept => kept.label === card.label));
      journey.reward.cards = [...basic, ...journey.rollCards(cards.length - basic.length, candidates)];
    }
  }
  return { ...save, run, journey };
}
