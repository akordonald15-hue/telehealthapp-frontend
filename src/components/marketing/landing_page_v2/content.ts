import { BRAND_SUPPORT_EMAIL } from "@/lib/brand";

export type ImageSrc = string | null;

export const images = {
  hero: {
    avatars: [
      "/img/landing-v2/hero/avatar-1.webp",
      "/img/landing-v2/hero/avatar-2.webp",
      "/img/landing-v2/hero/avatar-3.webp",
      "/img/landing-v2/hero/avatar-4.webp",
    ],
  },
  introBanner: {
    avatars: [
      "/img/landing-v2/intro-banner/avatar-nurse.webp",
      "/img/landing-v2/intro-banner/avatar-man-with-cap.webp",
      "/img/landing-v2/intro-banner/avatar-woman-on-phone.webp",
      "/img/landing-v2/intro-banner/avatar-smiling-woman.webp",
    ],
  },
  whyChoose: {
    pattern: "/img/landing-v2/why-choose/pattern.webp",
    photo: "/img/Dr michael Idam.jpg",
    doctor: "/img/Dr Paul Chinonso.jpg",
  },
  howWeCanHelp: {
    pattern: "/img/landing-v2/how-we-can-help/pattern.webp",
    photo: "/img/Dr effiong Okon.jpg",
  },
  campaigns: {
    campaignDesign02: "/img/landing-v2/campaigns/who-can-participate.webp",
    founders50: "/img/landing-v2/campaigns/founder-50-for-you.webp",
    campaignDesign06: "/img/landing-v2/campaigns/founder-50-coverage.webp",
    worldMenopauseDay: "/img/landing-v2/campaigns/world-menopause-day.webp",
    worldPolioDay: "/img/landing-v2/campaigns/world-polio-day.webp",
  },
  testimonials: {
    crystalMaiden: "/img/landing-v2/testimonials/crystal-maiden.webp",
    amaraJohnson: "/img/landing-v2/testimonials/amara-johnson.webp",
    sarahBenson: "/img/landing-v2/testimonials/sarah-benson.webp",
    jamesWilliams: "/img/landing-v2/testimonials/james-williams.webp",
    gregUdo: "/img/landing-v2/testimonials/greg-udo.webp",
    sarahBensonAlt: "/img/landing-v2/testimonials/sarah-benson-2.webp",
  },
  appCta: {
    photo: "/img/landing-v2/app-cta/hands.webp",
  },
};

// `slide` is the landscape poster shown in the carousel; `poster` is the portrait frame shown while the video loads.
export type HeroVideo = { title: string; src: string; poster: string; slide: string };

const heroVideo = (name: string, title: string): HeroVideo => ({
  title,
  src: `/videos/landing-v2/hero/${name}.mp4`,
  poster: `/videos/landing-v2/hero/${name}-poster.webp`,
  slide: `/videos/landing-v2/hero/${name}-slide.webp`,
});

const heroVideos = [
  heroVideo("caretekk-explained", "A nurse explains how Caretekk works"),
  heroVideo("home-visit", "A Caretekk nurse visits an elderly patient at home"),
  heroVideo("nurse-joy-prevention", "Nurse Joy on why prevention matters"),
  heroVideo("safe-medication", "A Caretekk nurse on taking medication safely"),
];

// Each video appears twice so the row can loop without a visible jump; the first one starts in the centre.
export const heroSlides = [...heroVideos, ...heroVideos];
export const heroVideoCount = heroVideos.length;

export const navLinks = [
  { label: "Home", href: "#home" },
  { label: "Why Caretekk", href: "#why-caretekk" },
  { label: "Services", href: "#services" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
];

export const steps = [
  {
    title: "Create your account",
    description: "Start by downloading and signing into the app",
    descriptionClassName: "max-w-[310px]",
    tone: "green",
  },
  {
    title: "Verify your Identity",
    description: "Upload any of your ID to be able to identify your identity",
    descriptionClassName: "max-w-[366px]",
    tone: "yellow",
  },
  {
    title: "Choose your path",
    description: "You can then proceed to book or schedule for your appointment",
    descriptionClassName: "max-w-[366px]",
    tone: "blue",
  },
] as const;

// The artwork's box inside the 299×284 post frame, in px, as placed in the design.
export type CampaignArtwork = { src: ImageSrc; x: number; y: number; width: number; height: number };

export type CampaignPost = {
  author: string;
  avatar: ImageSrc | "logo";
  artwork: CampaignArtwork;
  alt: string;
};

const davidPost = (artwork: CampaignArtwork, alt: string): CampaignPost => ({
  author: "David Johnson",
  avatar: "logo",
  artwork,
  alt,
});

const caretekkPost = (artwork: CampaignArtwork, alt: string): CampaignPost => ({
  author: "Caretekk Health Technologies",
  avatar: "logo",
  artwork,
  alt,
});

const participatePost = davidPost(
  { src: images.campaigns.campaignDesign02, x: 0, y: -10, width: 299.33, height: 383 },
  "Caretekk campaign poster. Who can participate? Both new and existing Caretekk users, subject to the campaign terms.",
);
const founderPost = davidPost(
  { src: images.campaigns.founders50, x: -4.5, y: -37, width: 308.63, height: 394 },
  "Caretekk campaign poster. Is Founder 50 consultation for you? Founder 50 is open to eligible new and existing Caretekk users. New users can register on the platform and existing users can log in. Eligible users can redeem the offer and book an available doctor consultation.",
);
const coveragePost = caretekkPost(
  { src: images.campaigns.campaignDesign06, x: 0, y: -39, width: 303.15, height: 387 },
  "Caretekk campaign poster. Does Founder 50 cover all Caretekk services? No. The offer covers the eligible doctor consultation described in the campaign terms. Other services may have separate fees.",
);
const menopausePost = caretekkPost(
  { src: images.campaigns.worldMenopauseDay, x: -4.5, y: -32, width: 307.92, height: 385 },
  "Caretekk poster for World Menopause Day. Take control of your health through every stage of life, menopause or andropause. Six symptoms surround an older couple on a sofa: fatigue and low energy, sleep disruptions and insomnia, mood shifts and emotional waves, brain fog and focus gaps, joint stiffness and aches, and fluctuations in libido.",
);
const polioPost = caretekkPost(
  { src: images.campaigns.worldPolioDay, x: -33.02, y: -24.36, width: 354.83, height: 433.36 },
  "Caretekk poster for World Polio Day, 24 October 2026. A nurse gives a child polio drops while his mother holds him. Protect every child, keep Nigeria polio-free. Just 2 drops protect your child for life. Book routine immunisations with Caretekk.",
);

export const campaignRows: CampaignPost[][] = [
  [participatePost, founderPost, coveragePost, menopausePost, polioPost],
  [participatePost, coveragePost, founderPost, coveragePost, polioPost, coveragePost],
];

// Flags the items that already appeared in an earlier row or card, so screen readers hear each one once.
export function markRepeats<T>(rows: T[][]) {
  const seen = new Set<T>();

  return rows.map((row) =>
    row.map((item) => {
      const repeat = seen.has(item);
      seen.add(item);
      return { item, repeat };
    }),
  );
}

export type Testimonial = {
  name: string;
  detail: string;
  avatar: ImageSrc;
  quote: string;
};

const crystalMaiden: Testimonial = {
  name: "Crystal Maiden",
  detail: "UIUX Designer",
  avatar: images.testimonials.crystalMaiden,
  quote:
    "My dad doesn't like going to the hospital, so having a nurse attend to him at home was very convenient. Very nice platform. The doctor was patient with all my plenty questions.",
};

const amaraJohnson: Testimonial = {
  name: "Amara Johnson",
  detail: "Eket, Akwa Ibom",
  avatar: images.testimonials.amaraJohnson,
  quote:
    "The nurse that came to attend to my mum was very professional and patient with her. We really appreciate the service. Very affordable consultation and the doctor was attentive. Money well spent.",
};

const sarahBenson: Testimonial = {
  name: "Sarah Benson",
  detail: "Ikot Ekpene, Akwa Ibom",
  avatar: images.testimonials.sarahBenson,
  quote:
    "The homecare service is really helpful especially for those of us with elderly parents. At first I was skeptical about consulting a doctor online but the experience was surprisingly good.",
};

const jamesWilliams: Testimonial = {
  name: "James Williams",
  detail: "Eket, Akwa Ibom",
  avatar: images.testimonials.jamesWilliams,
  quote:
    "Having access to nursing and caregiving services through one platform gives our family more confidence in arranging her care",
};

const gregUdo: Testimonial = {
  name: "Greg Udo",
  detail: "Uyo, Akwa Ibom",
  avatar: images.testimonials.gregUdo,
  quote: "Honestly this is something we need more of in Nigeria. Not every time somebody will be running to the hospital.",
};

const jamesWilliamsAlt: Testimonial = {
  ...jamesWilliams,
  quote: "My dad doesn't like going to the hospital, so having a nurse attend to him at home was very convenient.",
};

const sarahBensonAlt: Testimonial = {
  name: "Sarah Benson",
  detail: "Ikot Ekpene, Akwa Ibom",
  avatar: images.testimonials.sarahBensonAlt,
  quote: "I love how convenient this is. Especially for working people who hardly have time.",
};

export const testimonialRows: Testimonial[][] = [
  [crystalMaiden, amaraJohnson, sarahBenson],
  [jamesWilliams, gregUdo, jamesWilliamsAlt, sarahBensonAlt],
  [crystalMaiden, amaraJohnson, sarahBenson],
];

export const footerColumns = [
  {
    title: "Company",
    links: [
      { label: "Why choose us", href: "#why-caretekk" },
      { label: "How to get started", href: "#how-it-works" },
      { label: "What we have done", href: "#campaigns" },
      { label: "Testimony", href: "#testimonials" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms", href: "#" },
      { label: "Privacy", href: "/privacy/advertising" },
    ],
  },
];

export const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61590257786343" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/caretekk-health-technologies-ltd/" },
  { label: "Instagram", href: "https://www.instagram.com/caretekk_health/" },
  { label: "TikTok", href: "https://www.tiktok.com/@caretekk.health" },
  { label: "Email", href: `mailto:${BRAND_SUPPORT_EMAIL}` },
] as const;
