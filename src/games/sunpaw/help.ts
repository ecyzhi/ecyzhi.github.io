/** How to play and the questions: shown under the game on the title screen, and in the game menu during a run. */
export const steps = [
  { title: 'Pick a path', body: 'Twelve floors down through the sewers: fights, elites, curious spots, nap spots, the peddler and honey pots, down to the Rat King.' },
  { title: 'Play poker hands', body: 'Each turn you hold 8 cards. Play up to 5 as a hand: pairs, straights, flushes and more. You get 2 plays and 2 discards a turn.' },
  { title: 'Build your deck', body: 'Win cards, relics and gold. Sharpen, remove and buy cards so your favourite hands hit harder.' },
];
export const faqs = [
  { q: 'How is a hand scored?', a: 'Score = (the hand’s base + the ranks of the cards that make the hand) × the hand’s multiplier. A pair of 7s is (4 + 7 + 7) × 2 = 36. Blade cards and many relics add to the multiplier.' },
  { q: 'What do the suits do?', a: 'Every scoring card claims an equal share of the score. Blade, Herb and Rune shares are damage. Shields turn half of their share into block, which soaks up the enemy’s next attack. Blades also add +1 multiplier, Herbs heal 2 HP, and Rune damage is a spell that ignores the enemy’s block.' },
  { q: 'How do I know what an enemy will do?', a: 'The badge above the enemy shows its next move: how hard it will hit, whether it will block, grow stronger, or weaken you. Some moves get past block: a fang hit ignores it, Shred wipes it first, and Frail makes your Shields weaker. Plan around it.' },
  { q: 'What are the marks on some cards?', a: 'Special cards carry a mod such as Ember (+6 base), Bubble (doubles the multiplier, may pop), Echo (scores twice), Gilded (gold), Iron (block if held), Thorn (bleed), Moon (draw) or Wild (any suit for a flush). Tap a card or open your deck to read them.' },
  { q: 'What is endless mode?', a: 'An endless run does not stop at the Rat King. Each time he falls you nap a little and climb down into a deeper sewer, where every enemy has about twice the health and hits harder. The peddler there also sells +10 max HP. Your best depth is kept on the title screen.' },
  { q: 'Is my run saved?', a: 'Yes. Your run is saved in this browser after every move, so you can close the tab and continue later. Nothing is sent anywhere.' },
];
