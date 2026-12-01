export interface HolidayCopy {
  loadingMessages: string[];
  emptyWishlist: string;
  shuffleButton: string;
  shufflingHeadline: string;
  readyCounter: (ack: number, total: number) => string;
  blindBannerTitle: string;
  blindBannerDesc: string;
  revealButton: string;
  revealModalTitle: string;
  revealModalWarning: string;
  acceptMissionBtn: string;
  missionAcceptedBadge: string;
  giftTapPrompt: string;
  dashboardGreeting: (name: string) => string;
  noEventsHeadline: string;
  noEventsSub: string;
  minParticipantsHint: (needed: number) => string;
  nudgeButton: string;
  heroTagline: string;
  heroSubcopy: string;
}

export function getCopy(funnyMode: boolean): HolidayCopy {
  if (funnyMode) {
    return {
      loadingMessages: [
        "Bribing the reindeer with artisanal carrots...",
        "Checking the Naughty List (twice)...",
        "Hiding gift receipts in the fireplace...",
        "Untangling 400 feet of fairy lights...",
        "Negotiating union breaks with the elves...",
        "Applying quantum encryption to Santa's sleigh...",
      ],
      emptyWishlist: "Mystery Box enthusiast (No wishlist added yet)",
      shuffleButton: "Unleash the Chaos (Shuffle & Send)",
      shufflingHeadline: "Mixing names in Santa's enchanted hat...",
      readyCounter: (ack, total) => `${ack}/${total} Elves Ready`,
      blindBannerTitle: "Blind Organizer Shield Active",
      blindBannerDesc:
        "Even your browser's Network tab can't peek! Pairings are locked in the North Pole vault until the Grand Reveal.",
      revealButton: "Reveal All Assignments",
      revealModalTitle: "Hold Your Reindeer!",
      revealModalWarning:
        "Are you sure? Once the sleigh lands, the secret is out forever! Every single Secret Santa pairing will be unmasked.",
      acceptMissionBtn: "Accept Mission & Seal Oath",
      missionAcceptedBadge: "Elf Duty Confirmed",
      giftTapPrompt: "Tap the shaking gift box to unwrap your secret match!",
      dashboardGreeting: (name) => `Ho-ho-hello, Chief Elf ${name}!`,
      noEventsHeadline: "Your sleigh is currently empty!",
      noEventsSub:
        "Spin up your first Secret Santa exchange and let the glorious holiday chaos begin.",
      minParticipantsHint: (needed) =>
        `Recruit ${needed} more ${needed === 1 ? "elf" : "elves"} before we can unleash the shuffle (minimum 3).`,
      nudgeButton: "Nudge Elf",
      heroTagline: "Secret Santa, Zero Spoilers. Even From You.",
      heroSubcopy:
        "Organize hilarious gift exchanges with mathematically fair shuffling, animated gift reveals, live wishlists, and an airtight Blind Organizer mode.",
    };
  }

  return {
    loadingMessages: [
      "Preparing Secret Santa pairings...",
      "Verifying participant list...",
      "Encrypting magic invite links...",
      "Formatting holiday invitations...",
      "Syncing with the exchange dashboard...",
    ],
    emptyWishlist: "No wishlist items added yet",
    shuffleButton: "Shuffle & Send Invitations",
    shufflingHeadline: "Generating fair Secret Santa assignments...",
    readyCounter: (ack, total) => `${ack}/${total} Confirmed`,
    blindBannerTitle: "Blind Organizer Mode Enabled",
    blindBannerDesc:
      "Assignments are strictly excluded from organizer API responses until you trigger the Grand Reveal.",
    revealButton: "Reveal All Assignments",
    revealModalTitle: "Confirm Grand Reveal",
    revealModalWarning:
      "This action is permanent. All Secret Santa pairings will become visible on your event dashboard.",
    acceptMissionBtn: "Confirm Participation",
    missionAcceptedBadge: "Participation Confirmed",
    giftTapPrompt: "Click the gift box to reveal your assigned recipient.",
    dashboardGreeting: (name) => `Welcome back, ${name}`,
    noEventsHeadline: "No Secret Santa events yet",
    noEventsSub:
      "Create your first gift exchange event to add participants and generate secret pairings.",
    minParticipantsHint: (needed) =>
      `Add ${needed} more ${needed === 1 ? "participant" : "participants"} to enable shuffling (minimum 3 required).`,
    nudgeButton: "Resend Invite",
    heroTagline: "Effortless Secret Santa, Strictly Confidential.",
    heroSubcopy:
      "Organize fair gift exchanges with guaranteed derangement shuffling, private magic links, live wishlists, and spoiler-free tracking.",
  };
}
