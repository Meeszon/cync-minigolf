import * as Haptics from 'expo-haptics';

/** The round's haptics, named by what they confirm (DECISIONS › Haptics in round). */
export const roundHaptics = {
  /** The first ball settles on the tee: the round is on. */
  landing() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },
  /** The highlight lands on this phone's player. */
  yourTurn() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  },
  /** The next player's ball rolls into the live spot. */
  turn() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  },
  /** The nav number rolls on to the next hole, like a dial's detent. */
  newHole() {
    void Haptics.selectionAsync();
  },
  /** A hole in one: the ball drops into the cup. */
  ballIn() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  },
  /** A hole in one: "Hole in one!" pops up. */
  celebrate() {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  },
  /** The free-drink ticket lands in the Order tab. */
  stored() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },
};

export type RoundHaptic = keyof typeof roundHaptics;
