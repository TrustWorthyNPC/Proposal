import { describe, expect, it } from "vitest";

import { storyContent } from "@/content/story";
import { getNoButtonLabel, getNoFollowup, shouldRevealKitten } from "@/lib/invitation-state";

describe("date invitation interactions", () => {
  const invitation = storyContent.invitation;

  it("keeps every requested NO label in order and leaves later clicks labeled", () => {
    const labels = invitation.noButtonStages.map((_, index) =>
      getNoButtonLabel(
        index + 1,
        invitation.noButtonStages,
        invitation.initialNoButton,
        invitation.noButtonAfterKitten,
      ),
    );

    expect(labels).toEqual([
      "Are you sure? 🥺",
      "Think again...",
      "Pleaseeeee",
      "Pretty please? 🥹",
      "I'll buy you fries 🍟",
      "PLEASE PLEASE PLEASE",
      "Look at this face... 🥺",
    ]);
    expect(
      getNoButtonLabel(
        8,
        invitation.noButtonStages,
        invitation.initialNoButton,
        invitation.noButtonAfterKitten,
      ),
    ).toBe("NO 😭");
  });

  it("reveals the kitten on the seventh NO click and keeps later messages cycling", () => {
    expect(shouldRevealKitten(6, invitation.noButtonStages.length)).toBe(false);
    expect(shouldRevealKitten(7, invitation.noButtonStages.length)).toBe(true);
    expect(getNoFollowup(8, invitation.noButtonStages.length, invitation.noFollowups)).toBe(
      "MY LAST TWO BRAIN CELLS ARE BEGGING.",
    );
    expect(getNoFollowup(12, invitation.noButtonStages.length, invitation.noFollowups)).toBe(
      "MY LAST TWO BRAIN CELLS ARE BEGGING.",
    );
  });
});
