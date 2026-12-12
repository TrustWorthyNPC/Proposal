import castleArtwork from "@/assets/moonlit-castle.webp";
import kittenArtwork from "@/assets/pleading-kitten.webp";

/**
 * Story copy and replaceable media live here. Add a hosted image URL to a
 * memory's `image` field and update its caption when personal photos are ready.
 * Set `musicUrl` to an audio file URL to use that instead of the ambient score.
 */
export const storyContent = {
  title: "A Story Written in Grey",
  recipientName: "Tanishka",
  recipientNicknames: ["Tanishka", "Tanu", "Kittu"] as const,
  recipientNames: "Tanishka · Tanu · Kittu",
  castleImage: castleArtwork,
  kittenImage: kittenArtwork,
  musicUrl: "/Music/Married Life - Michael Giacchino (1).mp3",
  opening: {
    firstLine: "Somewhere between all the ordinary days...",
    secondLine: "...you became my favourite part of them.",
    invitation: "A little story, made just for you, Tanishka.",
    button: "Open the gates",
  },
  gallery: {
    title: "Little moments, big feelings.",
    subtitle: "Some of my favourite memories have you in them.",
    memories: [
      {
        id: "memory-01",
        image: "/Photos/Pic_1.jpeg",
        caption: "A favourite moment to keep",
        note: "No. 01",
      },
      {
        id: "memory-02",
        image: "/Photos/Pic_2.jpeg",
        caption: "A little laugh worth keeping",
        note: "No. 02",
      },
      {
        id: "memory-03",
        image: "/Photos/pic_3.jpeg",
        caption: "The next page of our story",
        note: "No. 03",
      },
      {
        id: "memory-04",
        image: "/Photos/Pic_4.jpeg",
        caption: "A moment that feels like us",
        note: "No. 04",
      },
      {
        id: "memory-05",
        image: "/Photos/Pic_5.jpeg",
        caption: "The first day out",
        note: "No. 05",
      },
    ],
  },
  letter: {
    title: "There's something about you...",
    eyebrow: "For Tanu · A few things I hope you know",
    paragraphs: [
      "I don't think you realise how effortlessly you make ordinary moments feel special.",
      "It's the little things about you—the way you talk about things you love, your random expressions, your smile and all those tiny details that probably seem insignificant to you.",
      "I don't know how to explain it perfectly, but there's something about being around you that makes even the simplest moments worth remembering.",
      "And honestly, I'm really glad our paths crossed.",
    ],
    signature: "With all my heart, for my Kittu",
  },
  favourites: {
    title: "A few of your favourite things",
    subtitle: "The little details that make this story yours.",
    cards: [
      {
        id: "captain",
        title: "Someone's got a favourite super soldier...",
        subtitle: "Steve Rogers would probably approve of this little website.",
        art: "shield",
      },
      {
        id: "fries",
        title: "Important question: Can I interest you in some fries?",
        subtitle: "Because sharing fries is basically a love language.",
        art: "fries",
      },
      {
        id: "food",
        title: "Good food, good company and absolutely no plans to share the last bite.",
        subtitle: "Unless you ask very nicely.",
        art: "food",
      },
    ],
  },
  note: {
    title: "Before I ask you something...",
    paragraphs: [
      "I just wanted to say that I genuinely enjoy having you around.",
      "I like our conversations, our little moments and the memories we're making.",
      "I don't know what the future has planned, but I do know that I'd love to spend a little more time with you.",
      "So, here's something I've been wanting to ask...",
    ],
    button: "One last thing...",
  },
  invitation: {
    leadIn: "Okay, enough about all these memories...",
    followUp: "I have one little question for you.",
    question: "Would you go on a date with me?",
    yesButton: "YES ♡",
    initialNoButton: "NO :(",
    noButtonStages: [
      "Are you sure? 🥺",
      "Think again...",
      "Pleaseeeee",
      "Pretty please? 🥹",
      "I'll buy you fries 🍟",
      "PLEASE PLEASE PLEASE",
      "Look at this face... 🥺",
    ],
    kittenTitle: "Look at this little face...",
    kittenLine: "How can you say no to us? 🥺",
    lastChance: "Okay, one last chance?",
    noButtonAfterKitten: "NO 😭",
    noFollowups: [
      "MY LAST TWO BRAIN CELLS ARE BEGGING.",
      "STEVE ROGERS WOULDN'T GIVE UP THIS EASILY.",
      "PLEASE PLEASE PLEASE, I'LL EVEN GIVE YOU THE LAST FRY.",
      "THE KITTEN IS DISAPPOINTED IN YOU 😭",
    ],
    celebrationTitle: "WAIT... YOU SAID YES?!",
    celebrationLine: "I was really hoping you'd say that. ♡",
    celebrationLead: "Now, let's plan our little adventure.",
    celebrationNote: "One date, good food, lots of laughs and hopefully many more memories.",
    datePlan: {
      title: "Our little date ♡",
      location: "Somewhere with good food & extra fries",
      startsAt: "2027-02-13T19:00:00+05:30",
      durationMinutes: 150,
      note: "Good food, extra fries, and lots of laughs. Exact date to confirm together.",
    },
  },
} as const;
