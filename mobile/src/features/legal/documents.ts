export type LegalDocument = {
  title: string;
  /** Shows the notice that the text is not final. */
  draft?: boolean;
  sections: { heading?: string; body: string[]; link?: { label: string; url: string } }[];
};

// Drafts. Text in [SQUARE BRACKETS] is a blank for the owners and their lawyer, and the screen highlights it.
// Keep the privacy text in step with supabase/migrations, src/sync, src/sky/usePlace.ts and features/market/location.ts.

export const TERMS: LegalDocument = {
  title: "Terms of Service",
  draft: true,
  sections: [
    {
      body: [
        "Effective date: [EFFECTIVE DATE]",
        "These terms are an agreement between you and [COMPANY NAME], which runs AstroWorld. If you do not agree to them, please do not create an account.",
      ],
    },
    {
      heading: "What AstroWorld is",
      body: [
        "AstroWorld is an app for amateur astronomers. It has a starmap, observing plans, an observation log, a community feed, and a place to list used gear.",
      ],
    },
    {
      heading: "Your account",
      body: [
        "You need an account to use the app. Give an email address you can be reached at, keep your sign-in details to yourself, and tell us if you think someone else is using your account.",
        "Minimum age: [MINIMUM AGE, TO BE DECIDED WITH A LAWYER].",
      ],
    },
    {
      heading: "What you post",
      body: [
        "Your notes, photos, posts, listings, and messages stay yours. You let us store them, and show them to the people the feature is meant for, so that the app can work. For example, a post is shown to other signed-in members.",
        "Only post what you have the right to share. [LAWYER TO CONFIRM THE WORDING OF THIS PERMISSION]",
      ],
    },
    {
      heading: "How we treat each other",
      body: [
        "Keep AstroWorld welcoming and constructive. Do not post anything abusive, hateful, sexual, threatening, or illegal. Do not harass people, pretend to be someone else, send spam, or reveal another person’s private details, including where they observe.",
        "There is no tolerance for abusive content or abusive members. We may remove content or close an account that breaks these rules.",
        "To report something, write to [CONTACT EMAIL].",
      ],
    },
    {
      heading: "Buying and selling gear",
      body: [
        "Listings come from members. AstroWorld does not take payments, ship anything, or check sellers, buyers, or equipment. A sale is between the two of you, so look the gear over and take care when you meet or pay.",
        "Only list gear that you own, are allowed to sell, and have described honestly.",
      ],
    },
    {
      heading: "At the eyepiece",
      body: [
        "Positions, plans, and conditions in the app are guidance and can be wrong. Decide for yourself whether a site, the weather, and the way there are safe, and get permission before going onto private land.",
        "Never look at the Sun through a telescope, binoculars, or a finder without a proper solar filter over the front. It can blind you at once.",
      ],
    },
    {
      heading: "Leaving",
      body: ["You can delete your account at any time in Settings, under Delete account. The screen lists what is removed. It cannot be undone."],
    },
    {
      heading: "Still to be written",
      body: [
        "Warranties and limits on liability: [LAWYER TO WRITE]",
        "How disputes are handled: [LAWYER TO WRITE]",
        "How you will hear about changes to these terms: [OWNERS TO DECIDE]",
        "Governing law: [GOVERNING LAW]",
      ],
    },
    { heading: "Contact", body: ["[COMPANY NAME]", "[CONTACT EMAIL]", "[POSTAL ADDRESS]"] },
  ],
};

export const PRIVACY: LegalDocument = {
  title: "Privacy Policy",
  draft: true,
  sections: [
    {
      body: [
        "Effective date: [EFFECTIVE DATE]",
        "This describes what AstroWorld, run by [COMPANY NAME], stores about you, where it goes, and how to remove it.",
      ],
    },
    {
      heading: "Your account and profile",
      body: [
        "We store your email address, when you accepted the terms, and when your account was created. Your password goes to our sign-in provider, Supabase. If you use Google to sign in, Google also gives us your name, email address, and profile picture link.",
        "Your profile can hold a username, display name, bio, photo, and home region. Other signed-in members can see your profile. Please keep the region broad, and leave out your exact home location.",
      ],
    },
    {
      heading: "Your observing records",
      body: [
        "Sessions, plans, saved sites, equipment, and photos that you save to your account are private to it. Other members cannot see them unless you share them in a post. Saved sites include exact coordinates, and sessions can include them too.",
        "These records are not end-to-end encrypted, so the people who run AstroWorld’s systems could technically read them.",
      ],
    },
    {
      heading: "Your location",
      body: [
        "The app asks before it uses your location, and only uses it while the app is open. You can say no and still use AstroWorld.",
        "For the starmap, your position is rounded to about 10 km, used on your phone, and remembered there. It is not sent to us.",
        "If you filter gear by distance, the app rounds your position to about 1 km and sends our server a search area around it. We do not save it to your account.",
      ],
    },
    {
      heading: "What other people can see",
      body: [
        "Posts, replies, likes, and who you follow are visible to signed-in members. Posts and listings you save are visible only to you.",
        "Marketplace listings, with their photos and approximate location, can be seen by anyone, even without an account.",
        "Profile, post, and listing photos can be opened by anyone who has the link. Photos in your observing log cannot.",
        "Messages can be read by you and the other person in the conversation. They are not end-to-end encrypted.",
        "Location details hidden inside photo files: [OWNERS TO CONFIRM WHETHER THESE ARE REMOVED BEFORE UPLOAD]",
      ],
    },
    {
      heading: "On your phone",
      body: [
        "AstroWorld keeps a copy of your observing records on your phone so that it works without a signal. Signing out removes that copy. If something has not synced yet, the copy stays, hidden, until you sign in again or someone else signs in on the phone.",
      ],
    },
    {
      heading: "Who handles the data",
      body: [
        "Supabase stores the accounts, database, and photos. PowerSync copies your observing records between our database and your devices. Google is involved only if you sign in with Google.",
        "Some sample pictures in the app load from Unsplash, which receives your IP address when they do.",
        "The app contains no advertising and no analytics or tracking software.",
        "Where the data is stored, and the agreements with these companies: [OWNERS TO CONFIRM]",
      ],
    },
    {
      heading: "Keeping and deleting",
      body: [
        "When you delete a single record, such as a session or a site, it is hidden at once but stays in our database, marked as deleted, until you delete your account.",
        "When you delete your account in Settings, we remove your sign-in, profile, observing records, posts, replies, listings, conversations, and photos. Replies that others left on your posts go too, and so do your conversations for the other person.",
        "If someone reported you or something you posted, that report stays. It holds the reason they gave and a reference number.",
        "How long backups and server logs are kept: [OWNERS TO CONFIRM]",
      ],
    },
    {
      heading: "Your rights",
      body: [
        "To ask for a copy of your data, a correction, or anything else about privacy, write to [CONTACT EMAIL].",
        "Rights under the laws where you live, and the legal grounds for using your data: [LAWYER TO WRITE]",
        "Children: [MINIMUM AGE AND RULES, TO BE DECIDED WITH A LAWYER]",
        "How you will hear about changes to this policy: [OWNERS TO DECIDE]",
      ],
    },
    { heading: "Contact", body: ["[COMPANY NAME]", "[CONTACT EMAIL]", "[POSTAL ADDRESS]"] },
  ],
};
